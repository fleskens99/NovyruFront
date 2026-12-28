export default function PersonalRecipeContent({ recipe, onEdit, onDelete, deleting }) {
  function handleAction(action) {
    return (event) => {
      event.stopPropagation();
      action(recipe);
    };
  }

  return (
    <>
      <div className="personal-summary">
        {recipe.meal_type && (
          <span className="personal-category">{recipe.meal_type}</span>
        )}

        <h3>{recipe.name}</h3>

        <div className="personal-meta">
          {recipe.prep_time != null && (
            <span>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
              {recipe.prep_time} min
            </span>
          )}
          {recipe.difficulty && (
            <span>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 22c-4 0-7-3-7-7 0-2 1-4 3-6 0 3 2 4 3 4 2-3 2-7 0-11 5 3 8 8 8 13 0 4-3 7-7 7Z" />
              </svg>
              {recipe.difficulty}
            </span>
          )}
        </div>
      </div>

      <div className="personal-actions">
        <button
          type="button"
          className="personal-edit"
          aria-label={`Edit ${recipe.name}`}
          disabled={deleting}
          onClick={handleAction(onEdit)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m3 17 13-13a3 3 0 0 1 4 4L7 21l-5 1Z M14 6l4 4" />
          </svg>
          Edit
        </button>
        <button
          type="button"
          className="personal-delete"
          aria-label={`Delete ${recipe.name}`}
          disabled={deleting}
          onClick={handleAction(onDelete)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 6h18M9 6V3h6v3M5 6l1 14q0 1 1 1h10q1 0 1-1l1-14M10 10v7m4-7v7" />
          </svg>
          Delete
        </button>
      </div>
    </>
  );
}
