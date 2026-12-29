import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getCurrentUser } from "../../api/helper/auth";
import * as planApi from "../../api/mealPlan";
import RecipeCard from "./RecipeCard";
import "../../Styling/MealPlan.css";

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const meals = ["Breakfast", "Lunch", "Dinner"];

// Use calendar dates so time zones and daylight saving cannot shift a week.
function monday(date) {
  const local = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  local.setDate(local.getDate() - (local.getDay() + 6) % 7);
  return [local.getFullYear(), String(local.getMonth() + 1).padStart(2, "0"),
    String(local.getDate()).padStart(2, "0")].join("-");
}

function errorMessage(error) {
  switch (error.response?.status) {
    case 401:
    case 403: return "Please log in again to manage your meal plan.";
    case 404: return "That week, meal or favorite is no longer available. Refresh the page.";
    case 409: return "This week or meal already exists. Refresh to see the latest plan.";
    default: return "Couldn’t update the meal plan. Refresh to check your saved changes.";
  }
}

export default function MealPlan({ favorites }) {
  const userId = getCurrentUser().id;
  const [weeks, setWeeks] = useState([]);
  const [selected, setSelected] = useState(() => monday(new Date()));
  const [start, setStart] = useState(selected);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [opened, setOpened] = useState(null);
  const week = weeks.find(item => item.start === selected) ?? weeks[0];
  const duplicate = weeks.some(item => item.start === start);

  useEffect(() => {
    const controller = new AbortController();
    planApi.getWeeks(userId, controller.signal)
      .then(setWeeks)
      .catch(err => { if (!controller.signal.aborted) setError(errorMessage(err)); })
      .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [userId]);

  async function save(change) {
    if (busy) return false;
    setBusy(true);
    setError("");
    try {
      await change();
      setWeeks(await planApi.getWeeks(userId));
      return true;
    } catch (err) {
      setError(errorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function createWeek(event) {
    event.preventDefault();
    if (!name.trim() || !start || duplicate) return;
    if (await save(() => planApi.createWeek(userId, start, name.trim()))) {
      setSelected(start);
      setName("");
      const next = new Date(start + "T12:00:00");
      next.setDate(next.getDate() + 7);
      setStart(monday(next));
    }
  }

  async function deleteWeek() {
    if (window.confirm(`Delete “${week.name}” (${week.start}) and all its planned meals?`)) {
      await save(() => planApi.deleteWeek(userId, week.start));
    }
  }

  return (
    <section className="meal-plan" aria-labelledby="plan-heading">
      <div className="eyebrow">MEAL PREP</div>
      <header className="page-header">
        <h2 id="plan-heading">Your weekly folders</h2>
        <p>Make a folder for each week, then place your favorite recipes on the day and meal you want to cook them.</p>
      </header>
      {error && <p role="alert">{error}</p>}
      <fieldset className="plan-layout" disabled={busy} aria-busy={busy}>
        <aside>
          <form onSubmit={createWeek} className="plan-create">
            <label>Week starting Monday
              <input type="date" required min="1000-01-06" max="9998-12-28" value={start}
                onChange={event => {
                  const value = event.target.value;
                  setStart(value ? monday(new Date(value + "T12:00:00")) : "");
                }} />
            </label>
            <input aria-label="Week folder name" value={name} onChange={event => setName(event.target.value)}
              maxLength={100} placeholder="e.g. Week of Oct 1" />
            <button type="submit" aria-label="Create folder" title="Create folder" disabled={!start || !name.trim() || duplicate}>Create</button>
          </form>
          {duplicate && name.trim() && <p role="status">This week already has a folder. Choose a different date.</p>}
          {weeks.map(item => (
            <button type="button" className="plan-folder" key={item.start} aria-pressed={week === item}
              onClick={() => setSelected(item.start)}>
              <span>{item.name || "Week"}<small>{item.start}</small></span><small>{item.entries.length}</small>
            </button>
          ))}
        </aside>
        {week ? (
          <section className="plan-board" aria-label={week.name}>
            <div className="plan-title">
              <h2>{week.name || week.start}</h2>
              <button type="button" onClick={deleteWeek}>Delete folder</button>
            </div>
            {!favorites.length ? <p><Link to="/">Star a recipe</Link> to add it to this week.</p>
              : <MealForm key={week.start} favorites={favorites} entries={week.entries}
                  onAdd={(id, day, meal) => save(() => planApi.addMeal(userId, week.start, id, day, meal))} />}
            {days.map(day => (
              <div className="plan-day" key={day}>
                <h3>{day}</h3>
                {meals.map(meal => (
                  <div className="plan-slot" key={meal}>
                    <h4>{meal}</h4>
                    {week.entries.filter(entry => entry.day === day.toUpperCase() && entry.meal === meal.toUpperCase()).map(entry => {
                      const recipe = entry.recipe;
                      return (
                        <div className="plan-chip" key={entry.id}>
                          <button type="button" title={recipe.name} onClick={() => setOpened(recipe)}>{recipe.name}</button>
                          <button type="button" aria-label={`Remove ${recipe.name} from ${day} ${meal}`}
                            onClick={() => save(() => planApi.removeMeal(userId, entry.id))}>×</button>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            ))}
          </section>
        ) : busy ? <p role="status">Loading weeks…</p> : <section className="empty-state"><h2>Create a weekly folder</h2><p>Enter a week name to start planning.</p></section>}
      </fieldset>
      {opened && <RecipePreview recipe={opened} onClose={() => setOpened(null)} />}
    </section>
  );
}

function MealForm({ favorites, entries, onAdd }) {
  const [id, setId] = useState("");
  const [day, setDay] = useState(days[0]);
  const [meal, setMeal] = useState("Dinner");
  const recipe = favorites.find(item => String(item.id) === id);
  const duplicate = recipe && entries.some(item =>
    item.day === day.toUpperCase() && item.meal === meal.toUpperCase() && item.recipe.id === recipe.id
  );

  async function add(event) {
    event.preventDefault();
    if (!recipe || duplicate) return;
    if (await onAdd(recipe.id, day, meal)) setId("");
  }

  return (
    <>
      <form className="plan-add" onSubmit={add}>
        <select aria-label="Favorite recipe" value={id} onChange={event => setId(event.target.value)}>
          <option value="">Choose a favorite</option>
          {favorites.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <select aria-label="Day" value={day} onChange={event => setDay(event.target.value)}>
          {days.map(value => <option key={value}>{value}</option>)}
        </select>
        <select aria-label="Meal type" value={meal} onChange={event => setMeal(event.target.value)}>
          {meals.map(value => <option key={value}>{value}</option>)}
        </select>
        <button type="submit" disabled={!recipe || duplicate}>Add</button>
      </form>
      {duplicate && <p role="status">Already planned for {day} {meal.toLowerCase()}.</p>}
    </>
  );
}

function RecipePreview({ recipe, onClose }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog ref={dialog} className="plan-preview" aria-label={recipe.name} onCancel={onClose}>
      <RecipeCard recipe={recipe} onClose={onClose} />
    </dialog>
  );
}
