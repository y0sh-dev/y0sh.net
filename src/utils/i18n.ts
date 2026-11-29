export interface AlternateLink {
  lang: 'ja' | 'en';
  href: string;
  label: string;
}

interface EntryLike {
  id: string;
  data: {
    lang: 'ja' | 'en';
    translationKey?: string;
  };
}

export function findAlternate<T extends EntryLike>(
  entries: T[],
  current: T,
  collection: string
): AlternateLink | undefined {
  const key = current.data.translationKey;
  if (!key) return undefined;

  const match = entries.find(
    (item) =>
      item.id !== current.id &&
      item.data.translationKey === key &&
      item.data.lang !== current.data.lang
  );
  if (!match) return undefined;

  return {
    lang: match.data.lang,
    href: `/${collection}/${match.id}/`,
    label: match.data.lang.toUpperCase(),
  };
}
