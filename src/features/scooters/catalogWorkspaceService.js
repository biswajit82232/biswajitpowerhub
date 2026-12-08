import { clearCache } from '../../lib/cache.js';
import { supabase, isSupabaseConfigured } from '../../lib/supabase.js';
import { MUTATION_TIMEOUT_MS, FETCH_TIMEOUT_MS, withTimeout } from '../../lib/utils.js';
import { normalizeCatalogWorkspace, validateCatalogDraft } from '../../lib/catalogWorkspace.js';

const DRAFT_TABLE = 'catalog_admin_drafts';
const PUBLICATION_TABLE = 'catalog_publications';

function throwIfError(error) {
  if (!error) return;
  const err = new Error(error.message || 'Catalog request failed.');
  err.code = error.code;
  throw err;
}

function firstRow(data) {
  return Array.isArray(data) ? data[0] : data;
}

export function createCatalogWorkspaceService(client) {
  const requireClient = () => {
    if (!client) throw new Error('Secure catalog persistence is unavailable. Connect the Admin workspace to Supabase.');
  };

  return {
    async loadDraft() {
      requireClient();
      const { data, error } = await withTimeout(
        client.from(DRAFT_TABLE).select('id,revision,payload,updated_at').eq('id', 1).single(),
        FETCH_TIMEOUT_MS,
        'Catalog draft load timed out.',
      );
      throwIfError(error);
      if (!data || Number(data.id) !== 1) throw new Error('The private catalog draft is missing. Apply the catalog workspace migration first.');
      return {
        revision: Number(data.revision),
        payload: normalizeCatalogWorkspace(data.payload),
        updatedAt: data.updated_at,
      };
    },

    async loadActivePublication() {
      requireClient();
      const { data, error } = await withTimeout(
        client.from(PUBLICATION_TABLE)
          .select('id,version,payload,parent_publication_id,is_active,created_at')
          .eq('is_active', true)
          .maybeSingle(),
        FETCH_TIMEOUT_MS,
        'Published catalog status timed out.',
      );
      throwIfError(error);
      return data || null;
    },

    async loadPublicationHistory() {
      requireClient();
      const { data, error } = await withTimeout(
        client.from(PUBLICATION_TABLE)
          .select('id,version,parent_publication_id,is_active,created_at')
          .order('version', { ascending: false }),
        FETCH_TIMEOUT_MS,
        'Catalog history load timed out.',
      );
      throwIfError(error);
      return Array.isArray(data) ? data : [];
    },

    async saveDraft(expectedRevision, payload) {
      requireClient();
      const checked = validateCatalogDraft(payload);
      if (!checked.ok) throw new Error(checked.message);
      const { data, error } = await withTimeout(
        client.rpc('save_admin_catalog_draft', {
          p_expected_revision: expectedRevision,
          p_payload: checked.catalog,
        }),
        MUTATION_TIMEOUT_MS,
        'Catalog save timed out. Check the saved revision before retrying.',
      );
      throwIfError(error);
      const row = firstRow(data);
      if (!row || row.revision == null) throw new Error('The database did not confirm the catalog save. Reload before retrying.');
      clearCache('scooters_v7');
      clearCache('scooters');
      return {
        revision: Number(row.revision),
        payload: normalizeCatalogWorkspace(row.payload),
        updatedAt: row.updated_at,
      };
    },

    async publishDraft(expectedRevision, expectedActivePublicationId) {
      requireClient();
      const { data, error } = await withTimeout(
        client.rpc('publish_admin_catalog_draft', {
          p_expected_revision: expectedRevision,
          p_expected_active_publication_id: expectedActivePublicationId || null,
        }),
        MUTATION_TIMEOUT_MS,
        'Catalog publish timed out. Check the active version before retrying.',
      );
      throwIfError(error);
      const row = firstRow(data);
      if (!row?.id) throw new Error('The database did not confirm the published version. Reload before retrying.');
      clearCache('scooters_v7');
      clearCache('scooters');
      return row;
    },

    async rollback(expectedActivePublicationId, previousPublicationId) {
      requireClient();
      const { data, error } = await withTimeout(
        client.rpc('rollback_admin_catalog_publication', {
          p_expected_active_publication_id: expectedActivePublicationId,
          p_previous_publication_id: previousPublicationId,
        }),
        MUTATION_TIMEOUT_MS,
        'Catalog rollback timed out. Check the active version before retrying.',
      );
      throwIfError(error);
      clearCache('scooters_v7');
      clearCache('scooters');
      return data;
    },
  };
}

export const catalogWorkspaceService = createCatalogWorkspaceService(
  isSupabaseConfigured ? supabase : null,
);
