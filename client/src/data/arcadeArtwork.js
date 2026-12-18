const featuredArtwork = {
  'treasure-hunt': 'treasure-hunt-jade-temple.webp',
  'zombie-survival': 'zombie-survival-3d-cover.webp',
  'tower-defense': 'tower-defense-autumn.webp',
};

export function arcadeArtwork(slug) {
  return `/game-art/${featuredArtwork[slug] ?? slug + '.webp'}`;
}
