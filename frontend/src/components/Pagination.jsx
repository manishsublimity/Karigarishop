import Icon from './Icon';

export default function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;
  return (
    <div className="pagination">
      <button disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page"><Icon name="arrowLeft" size={16} /></button>
      <span>Page <strong>{page}</strong> of {pages}</span>
      <button disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page"><Icon name="arrowRight" size={16} /></button>
    </div>
  );
}
