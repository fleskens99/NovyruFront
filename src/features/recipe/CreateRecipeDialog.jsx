import { useEffect, useRef, useState } from "react";
import { createRecipe } from "../../api/recipeApi";
import { buildRecipe } from "./recipeForm";
import "../../Styling/CreateRecipe.css";

export default function CreateRecipeDialog({ onCancel, onCreated }) {
  const dialog = useRef(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (saving) return;

    let recipe;
    try {
      recipe = buildRecipe(event.currentTarget);
    } catch (validationError) {
      setError(validationError.message);
      return;
    }

    setError("");
    setSaving(true);
    try {
      await createRecipe(recipe);
      onCreated();
    } catch (err) {
      setSaving(false);
      if (err.response?.status === 401) {
        setError("Your session expired. Log in again in another tab, then retry here.");
      } else if (err.response?.status === 400) {
        setError("Please check your recipe details and try again.");
      } else {
        setError("Could not confirm the save. Check your connection and account before retrying.");
      }
    }
  }

  return (
    <dialog
      className="create-recipe"
      ref={dialog}
      aria-labelledby="create-title"
      onCancel={event => {
        event.preventDefault();
        if (!saving) onCancel();
      }}
    >
      <button type="button" className="create-close" onClick={onCancel}
        disabled={saving} aria-label="Close">×</button>
      <h2 id="create-title">Create a recipe</h2>
      <p>Add one ingredient and one instruction per line. You will be listed as the author.</p>

      <form onSubmit={submit}>
        <fieldset disabled={saving}>
          <label>Name
            <input name="name" required maxLength={255} autoFocus />
          </label>
          <label>Description
            <textarea name="description" rows={3} maxLength={10000} />
          </label>

          <div className="create-row">
            <label>Prep time (minutes)
              <input name="prep_time" type="number" defaultValue={30} min={0} max={2147483647} required />
            </label>
            <label>Servings
              <input name="servings" type="number" defaultValue={2} min={1} max={2147483647} required />
            </label>
            <label>Difficulty
              <select name="difficulty">
                <option>Easy</option>
                <option>Medium</option>
                <option>Hard</option>
              </select>
            </label>
          </div>

          <label>Category
            <input name="meal_type" placeholder="Dinner, Baking, Salad..." maxLength={80} />
          </label>

          <div className="create-row">
            <label>Ingredients
              <textarea name="ingredients" rows={8} required
                placeholder={"200 g pasta\n2 eggs\n40 g parmesan"} />
            </label>
            <label>Instructions
              <textarea name="instructions" rows={8} required
                placeholder={"Boil the pasta.\nMix the sauce.\nToss together and serve."} />
            </label>
          </div>

          {error && <div role="alert">{error}</div>}
          <div className="create-actions">
            <button type="button" className="btn-white" onClick={onCancel}>Cancel</button>
            <button type="submit" className="btn-orange">
              {saving ? "Creating..." : "Create recipe"}
            </button>
          </div>
        </fieldset>
      </form>
    </dialog>
  );
}
