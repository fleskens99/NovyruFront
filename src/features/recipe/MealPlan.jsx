import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getCurrentUser } from "../../api/helper/auth";
import { getAccountData } from "../../api/accountApi";
import * as planApi from "../../api/mealPlan";
import RecipeCard from "./RecipeCard";
import "../../Styling/MealPlan.css";

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const meals = ["Breakfast", "Lunch", "Dinner", "Snack"];

// Use calendar dates so time zones and daylight saving cannot shift a week.
function calendarDate(date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")].join("-");
}

function monday(date) {
  const local = new Date(date);
  local.setDate(local.getDate() - (local.getDay() + 6) % 7);
  return calendarDate(local);
}

function errorMessage(error) {
  switch (error.response?.status) {
    case 401:
    case 403: return "Please log in again to manage your meal plan.";
    case 404: return "This recipe is no longer available. Refresh your recipes.";
    default: return "Couldn’t update the meal plan. Refresh to check your saved changes.";
  }
}

export default function MealPlan({ favorites }) {
  const userId = getCurrentUser().id;
  const [weeks, setWeeks] = useState([]);
  const [start, setStart] = useState(() => monday(new Date()));
  const [personal, setPersonal] = useState([]);
  const [accountError, setAccountError] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [opened, setOpened] = useState(null);
  const week = weeks.find(item => item.start === start);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    getAccountData(userId, { signal })
      .then(account => setPersonal(account.recipes))
      .catch(() => { if (!signal.aborted) setAccountError(true); });
    planApi.getWeeks(userId, signal)
      .then(setWeeks)
      .catch(err => { if (!signal.aborted) setError(errorMessage(err)); })
      .finally(() => { if (!signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [userId]);

  async function addMeal(recipeId, source, day, meal) {
    if (busy || !start) return false;
    const date = new Date(start + "T12:00:00");
    date.setDate(date.getDate() + days.indexOf(day));
    setBusy(true);
    setError("");
    try {
      const entry = await planApi.addMeal(userId, recipeId, source, calendarDate(date), meal.toUpperCase());
      setWeeks(current => {
        if (week) {
          return current.map(item => item.start === start
            ? { ...item, entries: [...item.entries, entry] } : item);
        }
        return [...current, { start, entries: [entry] }].sort((a, b) => b.start.localeCompare(a.start));
      });
      return true;
    } catch (err) {
      setError(errorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="meal-plan" aria-labelledby="plan-heading">
      <div className="eyebrow">MEAL PREP</div>
      <header className="page-header">
        <h2 id="plan-heading">Your weekly meal plan</h2>
        <p>Pick a week, then add a favorite or a personal recipe. Your first meal saves the week.</p>
      </header>
      {error && <p role="alert">{error}</p>}
      {accountError && <p role="alert">Couldn’t load your personal recipes.</p>}
      <fieldset className="plan-layout" disabled={busy} aria-busy={busy}>
        <aside>
          <div className="plan-create">
            <label>Week starting Monday
              <input type="date" required min="1000-01-06" max="9998-12-28" value={start}
                onChange={event => {
                  const value = event.target.value;
                  setStart(value ? monday(new Date(value + "T12:00:00")) : "");
                }} />
            </label>
          </div>
          {weeks.map(item => (
            <button type="button" className="plan-folder" key={item.start} aria-pressed={week === item}
              onClick={() => setStart(item.start)}>
              <span>{item.name || "Week"}<small>{item.start}</small></span><small>{item.entries.length}</small>
            </button>
          ))}
        </aside>
        {start ? (
          <section className="plan-board" aria-label={week?.name || start}>
            <div className="plan-title">
              <h2>{week?.name || "Week of " + start}</h2>
            </div>
            {favorites.length || personal.length
              ? <MealForm favorites={favorites} personal={personal} onAdd={addMeal} />
              : <p><Link to="/">Star a recipe</Link> or <Link to="/account">create a personal recipe</Link> to start planning.</p>}
            {days.map(day => (
              <div className="plan-day" key={day}>
                <h3>{day}</h3>
                {meals.map(meal => (
                  <div className="plan-slot" key={meal}>
                    <h4>{meal}</h4>
                    {week?.entries.filter(entry => entry.day === day.toUpperCase() && entry.meal === meal.toUpperCase()).map(entry => {
                      const recipe = entry.recipe;
                      return (
                        <div className="plan-chip" key={entry.id}>
                          <button type="button" title={recipe.name} onClick={() => setOpened(recipe)}>{recipe.name}</button>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            ))}
          </section>
        ) : <p>Select a week to plan meals.</p>}
      </fieldset>
      {opened && <RecipePreview recipe={opened} onClose={() => setOpened(null)} />}
    </section>
  );
}

function MealForm({ favorites, personal, onAdd }) {
  const [choice, setChoice] = useState("");
  const [day, setDay] = useState(days[0]);
  const [meal, setMeal] = useState("Dinner");
  // Personal and external IDs can overlap.
  const [source, id] = choice.split(":");
  const recipes = source === "USER" ? personal : favorites;
  const recipe = recipes.find(item => String(item.id) === id);

  async function add(event) {
    event.preventDefault();
    if (recipe && await onAdd(Number(recipe.id), source, day, meal)) setChoice("");
  }

  return (
    <form className="plan-add" onSubmit={add}>
      <select aria-label="Recipe" value={choice} onChange={event => setChoice(event.target.value)}>
        <option value="">Choose a recipe</option>
        {favorites.length > 0 && <optgroup label="Favorites">
          {favorites.map(item => <option key={item.id} value={`API:${item.id}`}>{item.name}</option>)}
        </optgroup>}
        {personal.length > 0 && <optgroup label="Personal recipes">
          {personal.map(item => <option key={item.id} value={`USER:${item.id}`}>{item.name}</option>)}
        </optgroup>}
      </select>
      <select aria-label="Day" value={day} onChange={event => setDay(event.target.value)}>
        {days.map(value => <option key={value}>{value}</option>)}
      </select>
      <select aria-label="Meal type" value={meal} onChange={event => setMeal(event.target.value)}>
        {meals.map(value => <option key={value}>{value}</option>)}
      </select>
      <button type="submit" disabled={!recipe}>Add</button>
    </form>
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
