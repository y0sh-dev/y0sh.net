export interface EntryLike {
  id: string;
  data: {
    lang: 'ja' | 'en';
    translationKey?: string;
  };
}

export interface PairedEntry<T extends EntryLike> {
  slug: string;
  primary: T;
  en?: T;
  langs: ('ja' | 'en')[];
}

export function isEnglishVariant(entry: EntryLike): boolean {
  return entry.id.startsWith('en/');
}

/**
 * Pair primary (non-`en/`) entries with their `en/` counterparts so each article
 * resolves to a single URL and switches language via the `ja / en` UI toggle.
 */
export function pairEntries<T extends EntryLike>(entries: T[]): PairedEntry<T>[] {
  const primaries = entries.filter((entry) => !isEnglishVariant(entry));
  const enEntries = entries.filter((entry) => isEnglishVariant(entry));

  return primaries.map((primary) => {
    const en = enEntries.find(
      (item) =>
        item.id === `en/${primary.id}` ||
        (primary.data.translationKey !== undefined &&
          item.data.translationKey === primary.data.translationKey)
    );
    const langs: ('ja' | 'en')[] = en ? ['ja', 'en'] : ['ja'];
    return {
      slug: primary.id,
      primary,
      en,
      langs,
    };
  });
}
