import defaultImage from "../../assets/default-recipes/default.jpg";

const images = import.meta.glob(
  "../../assets/default-recipes/*.{jpg,jpeg,png,webp}",
  {
    eager: true,
    query: "?url",
    import: "default",
  }
);

const cuisineImages = Object.fromEntries(
  Object.entries(images).map(([path, url]) => {
    const name = path.split("/").pop().split(".")[0];
    return [name.toLowerCase(), url];
  })
);

console.log("Imported cuisine images:", cuisineImages);

function RecipeImage({ recipe, className, loading }) {
  const cuisine = String(recipe.cuisine ?? "")
    .trim()
    .toLowerCase();

  const fallbackImage =
    cuisineImages[cuisine] || defaultImage;

  const originalImage =
    typeof recipe.image_url === "string"
      ? recipe.image_url.trim()
      : "";

  const imageUrl = originalImage || fallbackImage;

  console.log({
    recipe: recipe.name,
    cuisine,
    originalImage,
    fallbackImage,
    selectedImage: imageUrl
  });

  function handleImageError(event) {
    const image = event.currentTarget;
    const failedSrc = image.getAttribute("src");

    console.warn("Failed to load image:", failedSrc);

    if (failedSrc !== fallbackImage && failedSrc !== defaultImage) {
      image.src = fallbackImage;
    } else if (failedSrc !== defaultImage) {
      image.src = defaultImage;
    }
  }

  return (
    <img
      key={imageUrl}
      className={className}
      src={imageUrl}
      alt=""
      loading={loading}
      onError={handleImageError}
    />
  );
}

export default RecipeImage;