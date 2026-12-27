const units = new Set([
  "g", "kg", "mg", "ml", "cl", "l", "oz", "lb", "lbs",
  "tsp", "tbsp", "cup", "cups", "teaspoon", "teaspoons",
  "tablespoon", "tablespoons", "grams", "gram", "liters",
  "pinch", "pinches", "cloves", "clove", "slices", "slice",
]);

function lines(text) {
  return text.split("\n").map(line => line.trim()).filter(Boolean);
}

// "200 g pasta" has a unit, while "2 eggs" only has a count.
function parseIngredient(line, index) {
  const match = line.match(/^(\d+(?:[.,]\d+)?)\s+(.+)$/);
  if (!match || !Number.isFinite(Number(match[1].replace(",", ".")))) {
    throw new Error(`Ingredient ${index + 1} needs an amount and a name, like 200 g pasta or 2 eggs.`);
  }

  const quantity = Number(match[1].replace(",", "."));
  const words = match[2].split(/\s+/);
  const unit = units.has(words[0].toLowerCase()) ? words.shift() : null;
  const name = words.join(" ");

  if (!name || name.length > 255) {
    throw new Error(`Check the name of ingredient ${index + 1} (1–255 characters).`);
  }

  return { name, quantity, unit };
}

export function ingredientLine({ quantity, unit, name }) {
  return [quantity, unit, name].filter(value => value != null && value !== "").join(" ");
}

export function buildRecipe(form, previous = []) {
  const data = new FormData(form);
  const name = data.get("name").trim();
  const ingredients = lines(data.get("ingredients"));
  const instructions = lines(data.get("instructions"));

  if (!name) throw new Error("Enter a recipe name.");
  if (!ingredients.length || ingredients.length > 100) {
    throw new Error("Enter between 1 and 100 ingredients.");
  }
  if (!instructions.length || instructions.length > 100 || instructions.some(step => step.length > 2000)) {
    throw new Error("Enter 1–100 instructions with up to 2,000 characters per step.");
  }

  return {
    name,
    description: data.get("description").trim(),
    prep_time: Number(data.get("prep_time")),
    servings: Number(data.get("servings")),
    difficulty: data.get("difficulty"),
    meal_type: data.get("meal_type").trim(),
    ingredients: ingredients.map((line, index) => {
      // Preserve stored categories and uncommon units when editing existing lines.
      const original = previous.find(item => ingredientLine(item) === line);
      if (original) {
        const { name, quantity, unit, category } = original;
        return { name, quantity, unit, category };
      }
      const parsed = parseIngredient(line, index);
      const sameName = previous.find(item => item.name === parsed.name);
      return { ...parsed, category: sameName?.category };
    }),
    instructions,
  };
}
