import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { crudApi } from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { DeleteIcon, EditIcon } from './ActionIcons';
import { canDeleteRecords } from '../utils/authRoles';

const APP_NAME = 'Cargo Hub';
const APP_SLUG = 'cargo_hub';
const DEFAULT_EXPORT_LIMIT = 25;
const PAGE_SIZE_OPTIONS = [15, 25, 50, 75,100];

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const formatDateByLang = (value, lang) => {
  if (value === null || value === undefined || value === '') return '';
  const str = String(value).trim();
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s].*)?$/);
  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    return lang === 'en'
      ? `${day}/${month}/${year}`
      : `${day}/${month}/${year}`;
  }
  const parsed = value instanceof Date ? value : new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    const day = String(parsed.getDate()).padStart(2, '0');
    const month = String(parsed.getMonth() + 1).padStart(2, '0');
    const year = String(parsed.getFullYear());
    return lang === 'en'
      ? `${day}/${month}/${year}`
      : `${day}/${month}/${year}`;
  }
  return str;
};

const toDateInputValue = (value) => {
  if (value === null || value === undefined || value === '') return '';
  const str = String(value).trim();
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    return `${year}-${month}-${day}`;
  }
  const parsed = value instanceof Date ? value : new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    const year = String(parsed.getFullYear());
    const month = String(parsed.getMonth() + 1).padStart(2, '0');
    const day = String(parsed.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  return '';
};

export function CrudManager({
  user,
  resource,
  idField,
  fields,
  title,
  showIdColumn = true,
  exportLimit = DEFAULT_EXPORT_LIMIT,
  searchResultLimit = DEFAULT_EXPORT_LIMIT,
  showWarehouseSearch = false,
  onNavigate
}) {
  const { lang, t } = useLanguage();

  const effectiveUser = useMemo(() => {
    if (user) return user;
    try {
      const raw = localStorage.getItem('cargo_logistic_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, [user]);

  const canDelete = useMemo(
    () => canDeleteRecords(effectiveUser),
    [effectiveUser]
  );

  const initialExportLimit = useMemo(() => {
    if (
      typeof searchResultLimit === 'number' &&
      Number.isFinite(searchResultLimit) &&
      searchResultLimit > 0
    ) {
      return searchResultLimit;
    }
    if (
      typeof exportLimit === 'number' &&
      Number.isFinite(exportLimit) &&
      exportLimit > 0
    ) {
      return exportLimit;
    }
    return DEFAULT_EXPORT_LIMIT;
  }, [exportLimit, searchResultLimit]);

  const buildEmptyForm = useCallback(
    () => Object.fromEntries(fields.map((f) => [f.name, ''])),
    [fields]
  );

  const [items, setItems] = useState([]);
  const [form, setForm] = useState(buildEmptyForm);
  const [editingId, setEditingId] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [tableSearch, setTableSearch] = useState('');
  const [exportLimitInput, setExportLimitInput] = useState(
    String(initialExportLimit)
  );

  const [pageSize, setPageSize] = useState(25);
  const [currentPage, setCurrentPage] = useState(1);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const pageTitle = t.entities?.[resource]?.title || title;

  const getFieldLabel = useCallback(
    (field) => t.entities?.[resource]?.fields?.[field.name] || field.label,
    [resource, t]
  );

  const formatCellValue = useCallback(
    (field, value) => {
      if (value === null || value === undefined) return '';
      const isDateField =
        field.type === 'date' || /date/i.test(String(field.name || ''));
      if (isDateField) {
        return formatDateByLang(value, lang);
      }
      return String(value);
    },
    [lang]
  );

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await crudApi.list(resource);
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [resource]);

  useEffect(() => {
    setEditingId(null);
    setIsModalOpen(false);
    setDeleteTarget(null);
    setDeleting(false);
    setTableSearch('');
    setCurrentPage(1);
    setExportLimitInput(String(initialExportLimit));
    setForm(buildEmptyForm());
    setSuccess('');
    setError('');
    loadItems();
  }, [resource, initialExportLimit, buildEmptyForm, loadItems]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(buildEmptyForm());
    setError('');
    setSuccess('');
    setIsModalOpen(true);
  };

  const handleEdit = (item) => {
    setEditingId(item[idField]);
    const nextForm = {};

    for (const f of fields) {
      const raw = item[f.name];
      const isDateField =
        f.type === 'date' || /date/i.test(String(f.name || ''));

      if (raw === null || raw === undefined) {
        nextForm[f.name] = '';
      } else if (isDateField) {
        nextForm[f.name] = toDateInputValue(raw);
      } else {
        nextForm[f.name] = String(raw);
      }
    }

    setForm(nextForm);
    setSuccess('');
    setError('');
    setIsModalOpen(true);
  };

  const handleCancel = useCallback(() => {
    setEditingId(null);
    setForm(buildEmptyForm());
    setIsModalOpen(false);
  }, [buildEmptyForm]);

  const closeDeleteModal = useCallback(() => {
    if (!deleting) {
      setDeleteTarget(null);
    }
  }, [deleting]);

  useEffect(() => {
    if (!isModalOpen && !deleteTarget) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (deleteTarget) closeDeleteModal();
        else if (isModalOpen) handleCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isModalOpen, deleteTarget, handleCancel, closeDeleteModal]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const payload = Object.fromEntries(
      Object.entries(form).map(([key, val]) => [
        key,
        typeof val === 'string' ? val.trim() : val
      ])
    );

    try {
      if (editingId) {
        await crudApi.update(resource, editingId, payload);
        setSuccess(t.updatedMsg);
      } else {
        await crudApi.create(resource, payload);
        setSuccess(t.createdMsg);
      }
      setEditingId(null);
      setForm(buildEmptyForm());
      setIsModalOpen(false);
      await loadItems();
    } catch (err) {
      setError(err.message);
    }
  };

  const requestDelete = (item) => {
    if (!canDelete) return;
    setError('');
    setSuccess('');
    setDeleteTarget(item);
  };

  const confirmDelete = async () => {
    if (!canDelete) return;
    const targetId = deleteTarget?.[idField];
    if (targetId === null || targetId === undefined) return;
    setDeleting(true);
    setError('');
    setSuccess('');
    try {
      await crudApi.remove(resource, targetId);
      setSuccess(t.deletedMsg);
      setDeleteTarget(null);
      await loadItems();
    } catch (err) {
      setError(err.message);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const filteredItems = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    if (!q) return items;

    return items.filter((item) => {
      const searchableValues = [
        item[idField],
        ...fields.map((f) => formatCellValue(f, item[f.name])),
        item.RECEIPTNUMBER,
        item.CUSTOMERNAME,
        item.CUSTOMERTEL,
        item.SUPPLIERTEL,
        item.DESCRIPTION,
        item.STATUS,
        item.LOCATION,
        item.CTNNUMBER,
        item.ShippId
      ];

      return searchableValues.some((val) =>
        String(val ?? '').toLowerCase().includes(q)
      );
    });
  }, [items, fields, idField, tableSearch, formatCellValue]);

  useEffect(() => {
    setCurrentPage(1);
  }, [tableSearch, pageSize, items.length]);

  const totalItems = filteredItems.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);

  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [filteredItems, safePage, pageSize]);

  const rangeStart = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const rangeEnd = Math.min(totalItems, safePage * pageSize);

  const hasTableSearch = Boolean(tableSearch.trim());

  const parsedLimit = Number.parseInt(exportLimitInput, 10);
  const effectiveSearchLimit =
    Number.isFinite(parsedLimit) && parsedLimit > 0
      ? parsedLimit
      : DEFAULT_EXPORT_LIMIT;

  const showSearchExportsAndCount =
    hasTableSearch &&
    filteredItems.length > 0 &&
    filteredItems.length < effectiveSearchLimit;

  const isSearchAboveLimit =
    hasTableSearch && filteredItems.length >= effectiveSearchLimit;

  const handleExportPdf = () => {
    if (!showSearchExportsAndCount) return;

    const headers = [
      ...(showIdColumn ? [idField] : []),
      ...fields.map((f) => getFieldLabel(f))
    ];

    const rowsHtml = filteredItems
      .map((item) => {
        const cells = [
          ...(showIdColumn ? [String(item[idField] ?? '')] : []),
          ...fields.map((f) => formatCellValue(f, item[f.name]))
        ];
        return `<tr>${cells
          .map((cell) => `<td>${escapeHtml(cell)}</td>`)
          .join('')}</tr>`;
      })
      .join('');

    const searchInfo = tableSearch.trim()
      ? lang === 'en'
        ? `Filter: "${tableSearch.trim()}"`
        : `Filtre : "${tableSearch.trim()}"`
      : lang === 'en'
        ? 'All records'
        : 'Tous les enregistrements';

    const now = new Date();
    const datePart = formatDateByLang(now, lang);
    const timePart = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    const generatedAt =
      lang === 'en'
        ? `Generated: ${datePart} ${timePart}`
        : `Généré le : ${datePart} à ${timePart}`;

    const printWindow = window.open('', '_blank', 'width=1024,height=768');
    if (!printWindow) {
      setError(
        lang === 'en'
          ? 'Please allow pop-ups to export the PDF.'
          : 'Veuillez autoriser les pop-ups pour exporter le PDF.'
      );
      return;
    }

    printWindow.document.write(`
      <!doctype html>
      <html lang="${lang}">
        <head>
          <meta charset="utf-8" />
          <title>${escapeHtml(APP_NAME)} — ${escapeHtml(pageTitle)}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; color: #0f172a; }
            .brand { font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 4px; }
            h1 { margin: 0 0 6px; font-size: 20px; }
            .meta { margin-bottom: 16px; font-size: 12px; color: #475569; }
            table { width: 100%; border-collapse: collapse; font-size: 11px; }
            th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; overflow-wrap: anywhere; }
            th { background: #f1f5f9; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="brand">${escapeHtml(APP_NAME)}</div>
          <h1>${escapeHtml(pageTitle)}</h1>
          <div class="meta">${escapeHtml(searchInfo)} — ${filteredItems.length} ${
            lang === 'en' ? 'row(s)' : 'ligne(s)'
          } — ${escapeHtml(generatedAt)}</div>
          <table>
            <thead>
              <tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr>
            </thead>
            <tbody>
              ${
                rowsHtml ||
                `<tr><td colspan="${headers.length}">${escapeHtml(t.noRecords)}</td></tr>`
              }
            </tbody>
          </table>
          <script>
            window.onload = function () {
              window.print();
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleExportCsv = () => {
    if (!showSearchExportsAndCount) return;
    const headers = [
      ...(showIdColumn ? [idField] : []),
      ...fields.map((f) => getFieldLabel(f))
    ];
    const escapeCsv = (val) => {
      const str = String(val ?? '');
      const escaped = str.replace(/"/g, '""');
      return `"${escaped}"`;
    };
    const rows = filteredItems.map((item) => {
      const cells = [
        ...(showIdColumn ? [item[idField] ?? ''] : []),
        ...fields.map((f) => formatCellValue(f, item[f.name]))
      ];
      return cells.map(escapeCsv).join(';');
    });
    const csvContent =
      '\uFEFF' + [headers.map(escapeCsv).join(';'), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName = String(pageTitle || resource || 'export')
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '_')
      .replace(/^_|_$/g, '');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.setAttribute('download', `${APP_SLUG}_${safeName}_${dateStamp}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const searchLabel =
    lang === 'en' ? 'Search in warehouse' : 'Recherche dans entrepôt';

  return (
    <section className="cargo-crud-section">
      <div className="cargo-crud-toolbar">
        <div className="cargo-crud-heading">
          {(resource === 'warehouses' || resource === 'shipps') && onNavigate && (
            <div style={{ marginBottom: 6 }}>
              <button
                type="button"
                onClick={() =>
                  onNavigate(resource === 'warehouses' ? 'shipps' : 'warehouses')
                }
                style={modalStyles.switchButton}
              >
                {resource === 'warehouses'
                  ? lang === 'en'
                    ? '→ Go to Shipp'
                    : '→ Aller vers Shipp'
                  : lang === 'en'
                    ? '← Back to Warehouse'
                    : '← Retour vers Warehouse'}
              </button>
            </div>
          )}
          <h2 className="cargo-crud-title">{pageTitle}</h2>
        </div>

        <div className="cargo-search-block">
          <div className="cargo-search-row">
            <input
              type="search"
              value={tableSearch}
              onChange={(e) => setTableSearch(e.target.value)}
              placeholder={
                lang === 'en'
                  ? 'Search phone, receipt, customer...'
                  : 'Rechercher tél, reçu, client...'
              }
              aria-label={
                lang === 'en' ? 'Search records' : 'Rechercher dans le tableau'
              }
              style={modalStyles.tableSearchInput}
            />
            <div style={modalStyles.limitFieldWrapper}>
              <label
                htmlFor={`export-limit-${resource}`}
                style={modalStyles.limitLabel}
              >
                {lang === 'en' ? 'Max export' : 'Limite export'}
              </label>
              <input
                id={`export-limit-${resource}`}
                type="number"
                min="1"
                step="1"
                value={exportLimitInput}
                onChange={(e) => setExportLimitInput(e.target.value)}
                aria-label={
                  lang === 'en'
                    ? 'Export row limit'
                    : 'Limite de lignes pour les exports'
                }
                style={modalStyles.limitInput}
              />
            </div>
            {showSearchExportsAndCount && (
              <span
                style={modalStyles.searchCountBadge}
                title={
                  lang === 'en'
                    ? 'Filtered results count'
                    : 'Nombre de résultats filtrés'
                }
              >
                {filteredItems.length}{' '}
                {lang === 'en'
                  ? filteredItems.length === 1
                    ? 'match'
                    : 'matches'
                  : filteredItems.length === 1
                    ? 'résultat'
                    : 'résultats'}
              </span>
            )}
            {tableSearch && (
              <button
                type="button"
                onClick={() => setTableSearch('')}
                style={modalStyles.clearSearchButton}
              >
                {lang === 'en' ? 'Clear' : 'Effacer'}
              </button>
            )}
          </div>
          {isSearchAboveLimit && (
            <small style={modalStyles.searchLimitHint}>
              {lang === 'en'
                ? `Refine your search below ${effectiveSearchLimit} results to show the counter and export buttons.`
                : `Affinez votre recherche sous ${effectiveSearchLimit} résultats pour afficher le compteur et les exports.`}
            </small>
          )}
        </div>

        <div className="cargo-crud-actions">
          <button
            type="button"
            onClick={openAddModal}
            style={modalStyles.addButton}
          >
            + {t.addButton}
          </button>

          {showSearchExportsAndCount && (
            <>
              <button
                type="button"
                onClick={handleExportPdf}
                style={modalStyles.pdfButton}
              >
                {lang === 'en' ? 'Export PDF' : 'Exporter PDF'}
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                style={modalStyles.csvButton}
              >
                {lang === 'en' ? 'Export CSV' : 'Exporter CSV'}
              </button>
            </>
          )}
          {resource === 'warehouses' && showWarehouseSearch && (
            <button
              type="button"
              onClick={() => {}}
              style={modalStyles.searchButton}
            >
              {searchLabel}
            </button>
          )}
        </div>
      </div>

      {error && !isModalOpen && <p style={{ color: 'crimson' }}>{error}</p>}
      {success && <p style={{ color: 'seagreen' }}>{success}</p>}

      {loading ? (
        <p>{t.loading}</p>
      ) : (
        <>
          <div className="cargo-pagination-bar cargo-pagination-bar--top">
            <div className="cargo-pagination-controls">
              <label
                htmlFor={`page-size-top-${resource}`}
                className="cargo-pagination-label"
              >
                {lang === 'en' ? 'Rows:' : 'Lignes :'}
              </label>
              <select
                id={`page-size-top-${resource}`}
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="cargo-pagination-select"
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                style={modalStyles.clearSearchButton}
              >
                {lang === 'en' ? 'Previous' : 'Précédent'}
              </button>

              <span className="cargo-pagination-page">
                {safePage} / {totalPages}
              </span>

              <button
                type="button"
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={safePage >= totalPages}
                style={modalStyles.clearSearchButton}
              >
                {lang === 'en' ? 'Next' : 'Suivant'}
              </button>
            </div>

            <div className="cargo-pagination-summary">
              {lang === 'en'
                ? `Showing ${rangeStart}-${rangeEnd} of ${totalItems}`
                : `Affichage ${rangeStart}-${rangeEnd} sur ${totalItems}`}
            </div>
          </div>

          <div className="cargo-table-wrap">
            <table className="cargo-table">
              <thead>
                <tr>
                  {showIdColumn && <th>{idField}</th>}
                  {fields.map((f) => (
                    <th key={f.name}>{getFieldLabel(f)}</th>
                  ))}
                  <th>{t.actions}</th>
                </tr>
              </thead>
              <tbody>
                {paginatedItems.length === 0 ? (
                  <tr>
                    <td colSpan={fields.length + (showIdColumn ? 2 : 1)}>
                      {tableSearch.trim()
                        ? lang === 'en'
                          ? 'No matching records found.'
                          : 'Aucun résultat correspondant à la recherche.'
                        : t.noRecords}
                    </td>
                  </tr>
                ) : (
                  paginatedItems.map((item) => (
                    <tr key={item[idField]}>
                      {showIdColumn && <td>{item[idField]}</td>}
                      {fields.map((f) => (
                        <td key={f.name}>{formatCellValue(f, item[f.name])}</td>
                      ))}
                      <td className="cargo-actions-cell">
                        <div className="cargo-actions-group">
                          <button
                            type="button"
                            onClick={() => handleEdit(item)}
                            style={modalStyles.editButton}
                            title={t.editButton}
                            aria-label={t.editButton}
                          >
                            <EditIcon size={15} />
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => requestDelete(item)}
                              style={modalStyles.deleteButton}
                              title={t.deleteButton}
                              aria-label={t.deleteButton}
                            >
                              <DeleteIcon size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {isModalOpen && (
        <div style={modalStyles.overlay} onClick={handleCancel}>
          <div style={modalStyles.modal} onClick={(e) => e.stopPropagation()}>
            <div style={modalStyles.modalHeader}>
              <h3 style={modalStyles.modalTitle}>
                {editingId ? t.updateButton : t.addButton} — {pageTitle}
              </h3>
              <button
                type="button"
                onClick={handleCancel}
                style={modalStyles.closeBtn}
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            {error && (
              <p style={{ color: 'crimson', margin: '10px 16px 0' }}>{error}</p>
            )}

            <form
              onSubmit={handleSubmit}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: 12,
                padding: 16,
                overflowY: 'auto'
              }}
            >
              {fields.map((field) => {
                const label = getFieldLabel(field);
                return (
                  <div
                    key={field.name}
                    style={{ display: 'flex', flexDirection: 'column' }}
                  >
                    <label style={{ fontWeight: 600, marginBottom: 4 }}>
                      {label} {field.required ? '*' : ''}
                    </label>
                    <input
                      type={field.type || 'text'}
                      name={field.name}
                      value={form[field.name] ?? ''}
                      onChange={handleChange}
                      required={Boolean(field.required)}
                      placeholder={label}
                      style={{ padding: 8 }}
                    />
                  </div>
                );
              })}

              <div
                style={{
                  gridColumn: '1 / -1',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 8,
                  paddingTop: 10,
                  borderTop: '1px solid #e2e8f0'
                }}
              >
                <button
                  type="button"
                  onClick={handleCancel}
                  style={modalStyles.cancelButton}
                >
                  {t.cancelButton}
                </button>
                <button type="submit" style={modalStyles.submitButton}>
                  {editingId ? t.updateButton : t.addButton}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && canDelete && (
        <div style={modalStyles.overlay} onClick={closeDeleteModal}>
          <div
            style={{ ...modalStyles.modal, maxWidth: 460 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={modalStyles.modalHeader}>
              <h3 style={modalStyles.modalTitle}>
                {lang === 'en'
                  ? 'Confirm Deletion'
                  : 'Confirmer la suppression'}
              </h3>
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={deleting}
                style={modalStyles.closeBtn}
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <div style={{ padding: 20 }}>
              <p
                style={{
                  margin: '0 0 14px',
                  color: '#1e293b',
                  fontSize: 14.5
                }}
              >
                {lang === 'en'
                  ? 'Are you sure you want to delete this record? This action cannot be undone.'
                  : 'Voulez-vous vraiment supprimer cet enregistrement ? Cette action est irréversible.'}
              </p>

              <div
                style={{
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  padding: '10px 14px',
                  marginBottom: 20,
                  fontSize: 14,
                  color: '#0f172a'
                }}
              >
                <div style={{ marginBottom: 6 }}>
                  <strong>
                    {lang === 'en' ? 'Receipt Number:' : 'Numéro de reçu :'}
                  </strong>{' '}
                  {String(deleteTarget.RECEIPTNUMBER ?? '—')}
                </div>
                <div>
                  <strong>
                    {lang === 'en' ? 'Customer Name:' : 'Nom du client :'}
                  </strong>{' '}
                  {String(deleteTarget.CUSTOMERNAME ?? '—')}
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 10,
                  paddingTop: 12,
                  borderTop: '1px solid #e2e8f0'
                }}
              >
                <button
                  type="button"
                  onClick={closeDeleteModal}
                  disabled={deleting}
                  style={modalStyles.cancelButton}
                >
                  {t.cancelButton}
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  disabled={deleting}
                  style={modalStyles.confirmDeleteButton}
                >
                  {deleting
                    ? lang === 'en'
                      ? 'Deleting...'
                      : 'Suppression...'
                    : t.deleteButton}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

const modalStyles = {
  addButton: {
    backgroundColor: '#1d4ed8',
    color: '#ffffff',
    border: 'none',
    borderRadius: 6,
    padding: '8px 14px',
    fontWeight: 600,
    cursor: 'pointer'
  },
  pdfButton: {
    backgroundColor: '#b91c1c',
    color: '#ffffff',
    border: 'none',
    borderRadius: 6,
    padding: '8px 14px',
    fontWeight: 600,
    cursor: 'pointer'
  },
  csvButton: {
    backgroundColor: '#047857',
    color: '#ffffff',
    border: 'none',
    borderRadius: 6,
    padding: '8px 14px',
    fontWeight: 600,
    cursor: 'pointer'
  },
  searchButton: {
    backgroundColor: '#0f766e',
    color: '#ffffff',
    border: 'none',
    borderRadius: 6,
    padding: '8px 14px',
    fontWeight: 600,
    cursor: 'pointer'
  },
  tableSearchInput: {
    flex: '1 1 200px',
    minWidth: 0,
    width: '100%',
    padding: '8px 12px',
    borderRadius: 6,
    border: '1px solid #cbd5e1',
    fontSize: 13.5,
    boxSizing: 'border-box'
  },
  limitFieldWrapper: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    flexShrink: 0
  },
  limitLabel: {
    fontSize: 12,
    fontWeight: 600,
    color: '#334155'
  },
  limitInput: {
    width: 72,
    padding: '7px 8px',
    borderRadius: 6,
    border: '1px solid #cbd5e1',
    fontSize: 13,
    boxSizing: 'border-box'
  },
  searchCountBadge: {
    backgroundColor: '#eff6ff',
    color: '#1e3a8a',
    border: '1px solid #bfdbfe',
    borderRadius: 999,
    padding: '6px 10px',
    fontSize: 12,
    fontWeight: 600
  },
  searchLimitHint: {
    color: '#64748b',
    fontSize: 11.5,
    lineHeight: 1.3
  },
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    backdropFilter: 'blur(2px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: 16
  },
  modal: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    width: '100%',
    maxWidth: 760,
    maxHeight: '90vh',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 20px 50px rgba(2, 6, 23, 0.35)',
    overflow: 'hidden'
  },
  modalHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 16px',
    background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
    color: '#ffffff'
  },
  modalTitle: {
    margin: 0,
    fontSize: 16,
    fontWeight: 600
  },
  closeBtn: {
    background: 'transparent',
    border: 'none',
    color: '#ffffff',
    fontSize: 18,
    cursor: 'pointer',
    padding: '2px 6px'
  },
  switchButton: {
    backgroundColor: '#059b43',
    color: '#ffffff',
    border: '1px solid #092853',
    borderRadius: 6,
    padding: '6px 12px',
    fontSize: 12.5,
    fontWeight: 600,
    cursor: 'pointer'
  },
  cancelButton: {
    backgroundColor: '#64748b',
    color: '#ffffff',
    border: 'none',
    borderRadius: 6,
    padding: '8px 16px',
    fontWeight: 600,
    cursor: 'pointer'
  },
  submitButton: {
    backgroundColor: '#16a34a',
    color: '#ffffff',
    border: 'none',
    borderRadius: 6,
    padding: '8px 16px',
    fontWeight: 600,
    cursor: 'pointer'
  },
  confirmDeleteButton: {
    backgroundColor: '#dc2626',
    color: '#ffffff',
    border: 'none',
    borderRadius: 6,
    padding: '8px 16px',
    fontWeight: 600,
    cursor: 'pointer'
  },
  clearSearchButton: {
    backgroundColor: '#f1f5f9',
    color: '#0f172a',
    border: '1px solid #cbd5e1',
    borderRadius: 6,
    padding: '6px 12px',
    fontSize: 12.5,
    fontWeight: 600,
    cursor: 'pointer'
  },
  editButton: {
    backgroundColor: '#86efac',
    color: '#064e3b',
    border: '1px solid #4ade80',
    borderRadius: 6,
    width: 30,
    height: 30,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0,
    cursor: 'pointer'
  },
  deleteButton: {
    backgroundColor: '#fecaca',
    color: '#7f1d1d',
    border: '1px solid #f87171',
    borderRadius: 6,
    width: 30,
    height: 30,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0,
    cursor: 'pointer'
  }
};