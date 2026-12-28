import { useEffect, useRef, useState } from "react";
import { createRecipe, updateRecipe } from "../../api/recipeApi";
import { buildRecipe, ingredientLine } from "./recipeForm";
import "../../Styling/CreateRecipe.css";

export default function CreateRecipeDialog({ initialRecipe, onCancel, onSaved }) {
  const editing = Boolean(initialRecipe);
  const ingredients = initialRecipe?.ingredients ?? [];
  const difficulties = ["Easy", "Medium", "Hard"];
  if (initialRecipe?.difficulty && !difficulties.includes(initialRecipe.difficulty)) {
    difficulties.push(initialRecipe.difficulty);
  }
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
      recipe = buildRecipe(event.currentTarget, ingredients);
    } catch (validationError) {
      setError(validationError.message);
      return;
    }

    setError("");
    setSaving(true);
    try {
      if (editing) {
        await updateRecipe(initialRecipe.id, recipe);
      } else {
        await createRecipe(recipe);
      }
      onSaved();
    } catch (err) {
      setSaving(false);
      if (err.response?.status === 401) {
        setError("Your session expired. Log in again in another tab, then retry here.");
      } else if (err.response?.status === 404) {
        setError("This recipe is no longer available. Close the form and refresh your account.");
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
      <h2 id="create-title">{editing ? "Edit recipe" : "Create a recipe"}</h2>
      <p>Add one ingredient and one instruction per line.{!editing && " You will be listed as the author."}</p>

      <form onSubmit={submit}>
        <fieldset disabled={saving}>
          <label>Name
            <input name="name" defaultValue={initialRecipe?.name ?? ""} required maxLength={255} autoFocus />
          </label>
          <label>Description
            <textarea name="description" defaultValue={initialRecipe?.description ?? ""} rows={3} maxLength={10000} />
          </label>

          <div className="create-row">
            <label>Prep time (minutes)
              <input name="prep_time" type="number" defaultValue={initialRecipe?.prep_time ?? 30} min={0} max={2147483647} required />
            </label>
            <label>Servings
              <input name="servings" type="number" defaultValue={initialRecipe?.servings ?? 2} min={1} max={2147483647} required />
            </label>
            <label>Difficulty
              <select name="difficulty" defaultValue={editing ? initialRecipe.difficulty ?? "" : "Easy"}>
                {editing && !initialRecipe.difficulty && <option value="">Unspecified</option>}
                {difficulties.map(level => <option key={level}>{level}</option>)}
              </select>
            </label>
          </div>

          <label>Category
            <input name="meal_type" defaultValue={initialRecipe?.meal_type ?? ""} placeholder="Dinner, Baking, Salad..." maxLength={80} />
          </label>

          <div className="create-row">
            <label>Ingredients
              <textarea name="ingredients" rows={8} required
                defaultValue={ingredients.map(ingredientLine).join("\n")}
                placeholder={"200 g pasta\n2 eggs\n40 g parmesan"} />
            </label>
            <label>Instructions
              <textarea name="instructions" rows={8} required
                defaultValue={initialRecipe?.instructions?.join("\n") ?? ""}
                placeholder={"Boil the pasta.\nMix the sauce.\nToss together and serve."} />
            </label>
          </div>

          {error && <div role="alert">{error}</div>}
          <div className="create-actions">
            <button type="button" className="btn-white" onClick={onCancel}>Cancel</button>
            <button type="submit" className="btn-orange">
              {saving ? "Saving..." : editing ? "Save changes" : "Create recipe"}
            </button>
          </div>
        </fieldset>
      </form>
    </dialog>
  );
}
