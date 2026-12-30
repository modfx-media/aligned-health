import { queryRoutedContentOrFallback } from "./query";
import { RenderRoutedContent } from "./RenderRoutedContent";

export async function CMSRoute({
  path,
  children,
}: {
  path: string;
  children: React.ReactNode;
}) {
  const routed = await queryRoutedContentOrFallback(path);

  if (!routed) return children;

  return <RenderRoutedContent routed={routed} />;
}
