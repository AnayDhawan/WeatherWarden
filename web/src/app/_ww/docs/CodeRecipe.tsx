import type { Recipe } from "@/lib/ww/recipes";
import CodeBlock from "./CodeBlock";

export default function CodeRecipe({ recipe }: { recipe: Recipe }) {
  return (
    <section aria-labelledby={recipe.id}>
      <h2 id={recipe.id}>{recipe.title}</h2>
      <CodeBlock code={recipe.code} label={`${recipe.title} code`} language={recipe.language} />
    </section>
  );
}
