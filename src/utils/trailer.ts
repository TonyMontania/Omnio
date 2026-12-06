// Trailer of a movie or show, opened on YouTube in the browser (never
// embedded). TMDb finds the exact video when there is a key; otherwise
// a YouTube search for it is opened.

export function trailerSearchUrl(title: string, year?: string): string {
  const q = [title.trim(), year?.trim(), 'trailer'].filter(Boolean).join(' ')
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`
}

export const youtubeUrl = (key: string) => `https://www.youtube.com/watch?v=${encodeURIComponent(key)}`
