import type { FilterKey, SortKey } from '@/lib/archive-query'
import type { Locale } from './locale'

type FilmIndexKey =
  | 'genre'
  | 'themes'
  | 'country'
  | 'language'
  | 'year'
  | 'runtime'
  | 'awards'
  | 'studio'
  | 'director'
  | 'writer'
  | 'producer'
  | 'cinematographer'
  | 'composer'

export type PersonRoleKey =
  'director' | 'writer' | 'producer' | 'cinematographer' | 'composer' | 'actor'

type PersonIndexKey = 'born' | 'died' | 'country' | 'roles' | 'movements'

type MovementIndexKey =
  | 'years'
  | 'country'
  | 'pioneers'
  | 'faces'
  | 'cinematography'
  | 'signature'
  | 'influencedBy'
  | 'influenced'

export type SimilarReasonKey =
  'same-director' | 'same-movement' | 'same-collection' | 'shared-tag' | 'genre-decade'

export type Messages = {
  credit: string
  nav: {
    home: string
    switchLanguage: string
    movements: string
    collections: string
    menu: string
    skip: string
    searchPlaceholder: string
    searchLabel: string
    openSearch: string
    closeSearch: string
    archive: string
    random: string
    nostalgia: string
  }
  film: {
    sections: { trailer: string; cast: string; similar: string }
    playTrailer: string
    index: Record<FilmIndexKey, string>
    directorRole: string
    minutes: (n: number) => string
    similarReason: Record<SimilarReasonKey, string>
  }
  movement: {
    listTitle: string
    index: Record<MovementIndexKey, string>
    sections: { story: string; directors: string; films: string }
    previous: string
    next: string
    filmCount: (n: number) => string
    directorCount: (n: number) => string
  }
  collection: {
    listTitle: string
    columns: { number: string; film: string; director: string; genre: string; theme: string }
    others: string
    all: string
    filmCount: (n: number) => string
  }
  person: {
    roles: Record<PersonRoleKey, string>
    index: Record<PersonIndexKey, string>
    about: string
    films: string
    columns: { number: string; film: string; role: string; genre: string; theme: string }
    filmCount: (n: number) => string
    born: (year: string) => string
    similar: {
      directors: string
      actors: string
      filmCount: (n: number) => string
      reasons: {
        movement: string
        actor: (name: string) => string
        composer: (name: string) => string
        cinematographer: (name: string) => string
        film: (title: string) => string
        director: (name: string) => string
      }
    }
  }
  home: {
    sections: { movements: string; collections: string; archive: string; directors: string }
    all: { movements: string; collections: string; archive: string; directors: string }
    allShort: string
    notes: { current: string; next: string }
    swipe: string
    previousFilm: string
    nextFilm: string
  }
  rail: { previous: string; next: string }
  directors: {
    title: string
    description: string
    count: (n: number) => string
    showMore: string
  }
  archive: {
    title: string
    description: string
    heroMeta: (stats: { films: number; from: number; to: number; countries: number }) => string
    filters: Record<FilterKey, string>
    resultCount: (n: number) => string
    sortLabel: string
    sort: Record<SortKey, string>
    clear: string
    removeChip: (label: string) => string
    showMore: string
    empty: string
    filterButton: (selected: number) => string
    close: string
  }
  search: {
    directorLine: (films: number) => string
    actorLine: (films: number) => string
    movementLine: (films: number) => string
    collectionLine: (films: number) => string
    filmLine: (year: number) => string
    allResults: (films: number) => string
    noResults: string
    resultCount: (n: number) => string
  }
}

// Binlik ayırıcı dile göre: TR "3.128", EN "3,128".
const formatters = { tr: new Intl.NumberFormat('tr'), en: new Intl.NumberFormat('en') }
const count = (locale: Locale, n: number) => formatters[locale].format(n)

export const messages: Record<Locale, Messages> = {
  tr: {
    credit:
      "Bu site TMDB API'sini kullanır, ancak TMDB tarafından onaylanmamış ya da desteklenmemiştir.",
    nav: {
      home: 'Ana sayfa',
      switchLanguage: 'İngilizce sürüme geç',
      movements: 'Akımlar',
      collections: 'Koleksiyonlar',
      menu: 'Menü',
      skip: 'İçeriğe atla',
      searchPlaceholder: 'Ara…',
      searchLabel: 'Sitede ara',
      openSearch: 'Aramayı aç',
      closeSearch: 'Aramayı kapat',
      archive: 'Arşiv',
      random: 'Rastgele film',
      nostalgia: 'Nostalji',
    },
    film: {
      sections: {
        trailer: 'Fragman ve kareler',
        cast: 'Yönetmen ve oyuncular',
        similar: 'Benzer filmler',
      },
      playTrailer: 'Fragmanı oynat',
      index: {
        genre: 'Tür',
        themes: 'Temalar',
        country: 'Ülke',
        language: 'Dil',
        year: 'Yıl',
        runtime: 'Süre',
        awards: 'Ödüller',
        studio: 'Stüdyo',
        director: 'Yönetmen',
        writer: 'Senaryo',
        producer: 'Yapımcı',
        cinematographer: 'Görüntü',
        composer: 'Müzik',
      },
      directorRole: 'Yönetmen',
      minutes: (n) => `${n} dk`,
      similarReason: {
        'same-director': 'Aynı yönetmen',
        'same-movement': 'Aynı akım',
        'same-collection': 'Aynı koleksiyon',
        'shared-tag': 'Ortak etiket',
        'genre-decade': 'Aynı tür ve dönem',
      },
    },
    movement: {
      listTitle: 'Akımlar',
      index: {
        years: 'Yıllar',
        country: 'Ülke',
        pioneers: 'Öncüler',
        faces: 'Yüzleri',
        cinematography: 'Görüntü',
        signature: 'İmzası',
        influencedBy: 'Etkilendikleri',
        influenced: 'Etkiledikleri',
      },
      sections: { story: 'Akımın hikâyesi', directors: 'Yönetmenler', films: 'Filmler' },
      previous: 'Önceki salon',
      next: 'Sonraki salon',
      filmCount: (n) => `${n} film`,
      directorCount: (n) => `${n} yönetmen`,
    },
    collection: {
      listTitle: 'Koleksiyonlar',
      columns: { number: 'Sıra', film: 'Film', director: 'Yönetmen', genre: 'Tür', theme: 'Tema' },
      others: 'Diğer koleksiyonlar',
      all: 'Tüm koleksiyonlar',
      filmCount: (n) => `${n} film`,
    },
    person: {
      roles: {
        director: 'Yönetmen',
        writer: 'Senaryo',
        producer: 'Yapımcı',
        cinematographer: 'Görüntü',
        composer: 'Müzik',
        actor: 'Oyuncu',
      },
      index: {
        born: 'Doğum',
        died: 'Ölüm',
        country: 'Ülke',
        roles: 'Görevleri',
        movements: 'Akımlar',
      },
      about: 'Hakkında',
      films: 'Filmleri',
      columns: { number: 'Sıra', film: 'Film', role: 'Görevi', genre: 'Tür', theme: 'Tema' },
      filmCount: (n) => `Arşivde ${count('tr', n)} film`,
      born: (year) => `${year} doğumlu`,
      similar: {
        directors: 'Benzer yönetmenler',
        actors: 'Benzer oyuncular',
        filmCount: (n) => `${n} film`,
        reasons: {
          movement: 'Aynı akım',
          actor: (name) => `Ortak oyuncu: ${name}`,
          composer: (name) => `Ortak müzisyen: ${name}`,
          cinematographer: (name) => `Ortak görüntü yönetmeni: ${name}`,
          film: (title) => `Aynı film: ${title}`,
          director: (name) => `Ortak yönetmen: ${name}`,
        },
      },
    },
    home: {
      sections: {
        movements: 'Akımlar',
        collections: 'Koleksiyonlar',
        archive: 'Film arşivi',
        directors: 'Yönetmenler',
      },
      all: {
        movements: 'Tüm akımlar',
        collections: 'Tüm koleksiyonlar',
        archive: 'Tüm filmler',
        directors: 'Tüm yönetmenler',
      },
      allShort: 'Tümü',
      notes: { current: 'Bu hafta perdede', next: 'Gelecek hafta' },
      swipe: 'Diğer filmler için kaydır',
      previousFilm: 'Önceki film',
      nextFilm: 'Sonraki film',
    },
    rail: { previous: 'Önceki', next: 'Sonraki' },
    directors: {
      title: 'Yönetmenler',
      description: 'Sitedeki filmlerin bütün yönetmenleri, en çok filmi olandan başlayarak.',
      count: (n) => `${count('tr', n)} yönetmen`,
      showMore: 'Daha fazla göster',
    },
    archive: {
      title: 'Arşiv',
      description: 'Sitedeki bütün filmler. Türe, temaya, ülkeye, yıla ve dile göre süzebilirsin.',
      heroMeta: (s) => `${count('tr', s.films)} film · ${s.from}–${s.to} · ${s.countries} ülke`,
      filters: { genre: 'Tür', theme: 'Tema', country: 'Ülke', decade: 'Yıl', language: 'Dil' },
      resultCount: (n) => `${count('tr', n)} film`,
      sortLabel: 'Sırala',
      sort: {
        year: 'Yıl',
        'year-desc': 'Yıl (yeniden eskiye)',
        title: 'Ad',
        popular: 'Popülerlik',
        relevance: 'En uygun',
      },
      clear: 'Temizle',
      removeChip: (label) => `Kaldır: ${label}`,
      showMore: 'Daha fazla göster',
      empty: 'Bu seçimle eşleşen film yok.',
      filterButton: (n) => (n > 0 ? `Filtrele (${n})` : 'Filtrele'),
      close: 'Kapat',
    },
    search: {
      directorLine: (n) => `Yönetmen · ${count('tr', n)} film`,
      actorLine: (n) => `Oyuncu · ${count('tr', n)} film`,
      movementLine: (n) => `Akım · ${count('tr', n)} film`,
      collectionLine: (n) => `Koleksiyon · ${count('tr', n)} film`,
      filmLine: (year) => `Film · ${year}`,
      allResults: (n) => `Tüm sonuçlar (${count('tr', n)} film)`,
      noResults: 'Sonuç yok',
      resultCount: (n) => `${count('tr', n)} sonuç`,
    },
  },
  en: {
    credit: 'This product uses the TMDB API but is not endorsed or certified by TMDB.',
    nav: {
      home: 'Home',
      switchLanguage: 'Switch to Turkish',
      movements: 'Movements',
      collections: 'Collections',
      menu: 'Menu',
      skip: 'Skip to content',
      searchPlaceholder: 'Search…',
      searchLabel: 'Search the site',
      openSearch: 'Open search',
      closeSearch: 'Close search',
      archive: 'Archive',
      random: 'Random film',
      nostalgia: 'Nostalgia',
    },
    film: {
      sections: {
        trailer: 'Trailer and stills',
        cast: 'Director and cast',
        similar: 'Similar films',
      },
      playTrailer: 'Play trailer',
      index: {
        genre: 'Genre',
        themes: 'Themes',
        country: 'Country',
        language: 'Language',
        year: 'Year',
        runtime: 'Runtime',
        awards: 'Awards',
        studio: 'Studio',
        director: 'Directed by',
        writer: 'Screenplay',
        producer: 'Producers',
        cinematographer: 'Cinematography',
        composer: 'Music',
      },
      directorRole: 'Director',
      minutes: (n) => `${n} min`,
      similarReason: {
        'same-director': 'Same director',
        'same-movement': 'Same movement',
        'same-collection': 'Same collection',
        'shared-tag': 'Shared tag',
        'genre-decade': 'Same genre and decade',
      },
    },
    movement: {
      listTitle: 'Movements',
      index: {
        years: 'Years',
        country: 'Country',
        pioneers: 'Pioneers',
        faces: 'Faces',
        cinematography: 'Cinematography',
        signature: 'Signature',
        influencedBy: 'Influenced by',
        influenced: 'Influenced',
      },
      sections: { story: 'The story', directors: 'Directors', films: 'Films' },
      previous: 'Previous hall',
      next: 'Next hall',
      filmCount: (n) => (n === 1 ? '1 film' : `${n} films`),
      directorCount: (n) => (n === 1 ? '1 director' : `${n} directors`),
    },
    collection: {
      listTitle: 'Collections',
      columns: {
        number: 'No.',
        film: 'Film',
        director: 'Director',
        genre: 'Genre',
        theme: 'Theme',
      },
      others: 'Other collections',
      all: 'All collections',
      filmCount: (n) => (n === 1 ? '1 film' : `${n} films`),
    },
    person: {
      roles: {
        director: 'Director',
        writer: 'Writer',
        producer: 'Producer',
        cinematographer: 'Cinematography',
        composer: 'Music',
        actor: 'Actor',
      },
      index: {
        born: 'Born',
        died: 'Died',
        country: 'Country',
        roles: 'Roles',
        movements: 'Movements',
      },
      about: 'About',
      films: 'Films',
      columns: { number: 'No.', film: 'Film', role: 'Role', genre: 'Genre', theme: 'Theme' },
      filmCount: (n) => `${count('en', n)} ${n === 1 ? 'film' : 'films'} in the archive`,
      born: (year) => `born ${year}`,
      similar: {
        directors: 'Similar directors',
        actors: 'Similar actors',
        filmCount: (n) => (n === 1 ? '1 film' : `${n} films`),
        reasons: {
          movement: 'Same movement',
          actor: (name) => `Shared actor: ${name}`,
          composer: (name) => `Shared composer: ${name}`,
          cinematographer: (name) => `Shared cinematographer: ${name}`,
          film: (title) => `Same film: ${title}`,
          director: (name) => `Shared director: ${name}`,
        },
      },
    },
    home: {
      sections: {
        movements: 'Movements',
        collections: 'Collections',
        archive: 'Film archive',
        directors: 'Directors',
      },
      all: {
        movements: 'All movements',
        collections: 'All collections',
        archive: 'All films',
        directors: 'All directors',
      },
      allShort: 'All',
      notes: { current: 'On screen this week', next: 'Next week' },
      swipe: 'Swipe for more films',
      previousFilm: 'Previous film',
      nextFilm: 'Next film',
    },
    rail: { previous: 'Previous', next: 'Next' },
    directors: {
      title: 'Directors',
      description: 'Every director of the films on the site, starting with the most films.',
      count: (n) => `${count('en', n)} ${n === 1 ? 'director' : 'directors'}`,
      showMore: 'Show more',
    },
    archive: {
      title: 'Archive',
      description: 'Every film on the site. Filter by genre, theme, country, year and language.',
      heroMeta: (s) =>
        `${count('en', s.films)} ${s.films === 1 ? 'film' : 'films'} · ${s.from}–${s.to} · ${s.countries} ${s.countries === 1 ? 'country' : 'countries'}`,
      filters: {
        genre: 'Genre',
        theme: 'Theme',
        country: 'Country',
        decade: 'Year',
        language: 'Language',
      },
      resultCount: (n) => `${count('en', n)} ${n === 1 ? 'film' : 'films'}`,
      sortLabel: 'Sort',
      sort: {
        year: 'Year',
        'year-desc': 'Year (newest first)',
        title: 'Title',
        popular: 'Popularity',
        relevance: 'Best match',
      },
      clear: 'Clear',
      removeChip: (label) => `Remove: ${label}`,
      showMore: 'Show more',
      empty: 'No films match this selection.',
      filterButton: (n) => (n > 0 ? `Filter (${n})` : 'Filter'),
      close: 'Close',
    },
    search: {
      directorLine: (n) => `Director · ${count('en', n)} ${n === 1 ? 'film' : 'films'}`,
      actorLine: (n) => `Actor · ${count('en', n)} ${n === 1 ? 'film' : 'films'}`,
      movementLine: (n) => `Movement · ${count('en', n)} ${n === 1 ? 'film' : 'films'}`,
      collectionLine: (n) => `Collection · ${count('en', n)} ${n === 1 ? 'film' : 'films'}`,
      filmLine: (year) => `Film · ${year}`,
      allResults: (n) => `All results (${count('en', n)} ${n === 1 ? 'film' : 'films'})`,
      noResults: 'No results',
      resultCount: (n) => `${count('en', n)} ${n === 1 ? 'result' : 'results'}`,
    },
  },
}
