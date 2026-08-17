export function SpotifyEmbed({
  src,
  title,
}: {
  src: string;
  title: string;
}) {
  return (
    <iframe
      className="embed"
      title={title}
      src={src}
      width="100%"
      height={152}
      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
      loading="lazy"
    />
  );
}
