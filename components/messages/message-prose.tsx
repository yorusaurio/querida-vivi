export function MessageProse({ content }: { content: string }) {
  if (!content.trim()) {
    return <p className="text-wine/60">Este mensaje no tiene texto.</p>;
  }

  return <div className="whitespace-pre-wrap break-words text-lg leading-8 text-wine">{content}</div>;
}
