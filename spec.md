# bitdle.pl: specyfikacja wersji z artefaktu (21.12.2026)

Gra w zgadywanie polskiego rapu w stylu Heardle/Wordle. Ten dokument opisuje **dokładnie** wersję zbudowaną w artefakcie „bitdle” (prototyp w jednym pliku HTML), tak żeby dało się ją odtworzyć od zera w Claude Code.

---

## 1. Założenia ogólne

- Język interfejsu: polski. Ton krótki, luźny, „jak ziomek”, bez marketingowych haseł.
- Brak trybu 1v1.
- **Wykonawcy spoza gry:** kto jest na liście `banned` w `config/artists.json`, nie pojawia się jako główny wykonawca i nie ma własnej karty. Featy zostają.
- Wykonawcy na start: **Otsochodzi** i **OKI** (w prototypie zastąpieni zmyślonymi demo-wykonawcami).
- Mobile-first (ruch z TikToka/IG), ale ma dobrze wyglądać na komputerze.
- Jasny i ciemny motyw.

---

## 2. Tryby gry

Dwa tryby (przełącznik u góry) × trzy rodzaje rozgrywki (zakładki).

### 2.1 Codzienna
- Każdego dnia ten sam zestaw dla wszystkich graczy.
- **Trzy poziomy dziennie: Łatwy, Średni, Trudny.** Każdy poziom ma osobny utwór dnia (dla Audio i Tekstu).
- Nad grą linijka: „Utwór dnia **#N** · 21 grudnia” (numer dnia liczony od 21.12.2026 = #1). W Dokończ wers: „Wersy dnia #N”.
- Przyciski poziomów: ukończony poziom ma znak ✓ (trafione) albo ✕ (pudło).
- **W Codziennej NIE ma wyboru wykonawców** – zawsze losowanie ze wszystkich.
- Po zakończeniu rundy utwór jest **cały czas pokazany** (karta „reveal”, patrz 5.6), także po odświeżeniu i po powrocie na poziom. Okno z wynikiem wyskakuje tylko raz, zaraz po rundzie.
- Po skończeniu poziomu przycisk „Dalej: średni / trudny” prowadzi do następnego nierozegranego.

### 2.2 Bez końca
- Utwór za utworem. **Jedno życie** – jedna przegrana runda kończy grę.
- Poziomy: **Łatwy, Średni, Trudny, Mix**. **Mix = losowo ze wszystkich poziomów** (bez rosnącej trudności).
- Utwory nie powtarzają się, dopóki pula się nie wyczerpie.
- **Passa** (ogień obok logo): dni z rzędu z co najmniej jednym trafieniem w dowolnym trybie (kontur = dziś jeszcze nic nie trafione). Bieżąca seria Bez końca jest w zakładce Bez końca.
- Statystyki: tylko **seria** i **rekord** (najlepsza seria na danym poziomie). **Bez punktów.**
- Wybór **wykonawców / albumów / singli / featów** (patrz 6) – tylko tutaj.
- Zmiana wyboru zaczyna nową serię.

---

## 3. Rodzaje rozgrywki

### 3.1 Audio
- Fragmenty od pierwszego bitu w podglądzie (`lib/beat.ts`), kolejno: **0,1 / 0,5 / 1 / 2 / 5 / 15 s** (6 prób).
- Pominięcie albo pudło odblokowuje dłuższy fragment.
- Przycisk „Pomiń” pokazuje koszt: „Pomiń +0,4 s”, „+1 s” itd.
- Ocena odpowiedzi:
  - trafiony tytuł → wygrana,
  - **dobry wykonawca, zły utwór → „dobry wykonawca”** (żółty znacznik, dymek „Dobry wykonawca, inny utwór”),
  - inaczej → pudło.
- Odpowiedź wybierana z listy podpowiedzi (szukanie **tylko po tytule**; wykonawca jest widoczny pod tytułem, ale nie da się po nim szukać). Klawiatura: ↑ ↓ Enter, Esc zamyka listę.
- Docelowo: start od pierwszego uderzenia bitu (pomijanie ciszy/intro). W prototypie przy własnych mp3 wykrywany jest pierwszy głośny moment.

### 3.2 Tekst (wyłączony 31.12.2026, `KINDS` w `lib/constants.ts`)
- Fragment tekstu odsłaniany **po jednym słowie**; każde pudło albo pominięcie dokłada następne.
- **Limit 15 słów** (= 15 prób). Fragmenty muszą mieć ≥ 15 słów.
- Zgaduje się tytuł (tak jak w Audio).
- Pod tekstem pasek kresek = postęp słów; „Słowo 3 z 15. Każde pudło dokłada następne.”

### 3.3 Dokończ wers (wyłączony 31.12.2026)
- Pokazany wers z luką na końcu; wpisuje się brakujące słowa.
- **4 próby.** Podpowiedzi pojawiają się **w samej luce** (bez listy pod spodem i bez przycisku „Podpowiedź”):
  1. start: jedna linia,
  2. po 1. pudle: **liczba słów** (osobna linia na każde słowo),
  3. po 2. pudle: **liczba liter** (kreska na literę),
  4. po 3. pudle: **pierwsze litery** + „Ostatnia szansa”,
  5. po 4. pudle: przegrana, odpowiedź pokazana (przekreślona).
- Wybaczane: literówki (odległość Levenshteina: 0 dla ≤4 znaków, 1 dla 5–10, 2 dla >10) i brak polskich znaków.
- Codziennie 3 wersy po kolei (łatwy → średni → trudny); wynik dnia „X/3 trafione”.

### 3.4 Który nie pasuje
- Cztery tytuły: **trzy jednego wykonawcy, czwarty kogoś innego**. Wskazuje się ten czwarty. Wykonawców widać dopiero po odpowiedzi.
- **Jedna próba, na czas:** łatwy 10 s, średni 7 s, trudny 5 s, Mix 7 s. Koniec czasu = pudło.
- Tytuły są zakryte do kliknięcia **Start**. W Codziennej odświeżenie strony nie zatrzymuje zegara (`t0` w wyniku dnia).
- Codzienna: osobna czwórka na każdy poziom (`data/dni-niepasuje.json`). Bez końca: po trafieniu od razu „Następna”, zegar rusza sam.
- Czwarty numer nie ma nikogo wspólnego z pozostałymi trzema, nawet na feacie. Odpadają tytuły typu „Intro”, takie same tytuły u różnych raperów i tytuły z ksywą (`lib/odd.ts`).
- Klawisze 1–4 wskazują numer.

### 3.5 Wspólne
- Na ostatniej próbie „Pomiń” zmienia się w **„Pokaż tytuł” / „Pokaż odpowiedź”** i wymaga potwierdzenia w okienku („To twoja ostatnia próba…” → „Wróć do gry” / „Pokaż tytuł”), żeby nie przegrać przez missclick.
- Pudło: potrząśnięcie pola wpisywania.
- Spacja na komputerze = odtwórz fragment (gdy kursor nie jest w polu).

---

## 4. Trudność

**Trudność = popularność utworu na Deezerze, liczona wspólnie dla wszystkich wykonawców.**
- Łatwy: 12% najpopularniejszych (ok. 190 utworów),
- Średni: kolejne 28% (ok. 435),
- Trudny: reszta.

Bardziej znany wykonawca ma więc więcej łatwych utworów. Gdy w Bez końca wybrani wykonawcy mają na poziomie mniej niż 12 utworów, dobieramy najbliższe popularnością.

Tekst i wersy dziedziczą poziom po utworze, z którego pochodzą.

---

## 5. Wygląd: kierunek „plakat na klatce”

Papier, tusz, wąska wysoka typografia. Jedyny kolor na ekranie to kolor poziomu, na którym się gra.

### 5.1 Fonty (Google Fonts)
- **Big Shoulders Display** 800/900: logo, „CODZIENNA / BEZ KOŃCA”, długość fragmentu, tytuły utworów, nagłówki okien, numery w historii, duże liczby.
- **Instrument Sans** 400–700: cały tekst i interfejs, tekst piosenek i wersy.

### 5.2 Paleta
| Rola | Jasny | Ciemny |
|---|---|---|
| tło (papier) | `#F2F0EA` | `#131312` |
| tusz (tekst, przyciski) | `#151515` | `#EFEDE7` |
| szarość pomocnicza | `#8C8A84` | `#8C8A84` |
| linie | `#D3D0C7` | `#34332F` |
| tło pól/kafelków | `#E7E4DC` | `#1E1E1C` |

**Kolor poziomu** (jedyny akcent, zawsze tylko jeden naraz):
- Łatwy `#16A34A` (zielony), Średni `#EAB308` (żółty), Trudny `#DC2626` (czerwony), Mix `#2563EB` (niebieski).
- Gdzie: falka podczas odtwarzania, kreska pod aktywną próbą, luka w wersie, kwadracik przy logo, kropka przy nazwie poziomu, znacznik „dobry wykonawca”.
- Wynik (trafione/pudło) NIE ma kolorów: trafienie = pogrubione, pudło = przekreślone.

### 5.3 Kształty i detale
- Zaokrąglenia 2–6 px, **bez miękkich cieni, bez rozmyć, bez gradientów**.
- Pole wpisywania i przyciski: ramka 2 px w kolorze tuszu. Fokus pola: kreska 3 px w kolorze poziomu na dole.
- Hover: przyciski odwracają kolory (tusz ↔ papier), linki tekstowe się podkreślają, zaznaczony wiersz podpowiedzi robi się czarny.
- Animacje w trakcie rundy tylko funkcjonalne: pojawienie słowa, potrząśnięcie i skreślenie przy pudle, wejście okna. Koniec rundy w stylu plakatów: trafienie to pas podartego papieru w kolorze poziomu ze skrawkami, przegrana to plakat, który się odkleja i spada (ok. 1,7 s, dotknięcie pomija). Wyłączone przy `prefers-reduced-motion`.

### 5.4 Układ (od góry)
1. **Pasek górny** (przyklejony, pełne tło, gruba kreska 2 px pod spodem): logo „bitdle” + kwadracik w kolorze poziomu; po prawej linki tekstowe „zasady”, „wyniki” i ikonka motywu (słońce/księżyc).
2. **„CODZIENNA  BEZ KOŃCA”**: dwa duże słowa (Big Shoulders 900, wersaliki, rozmiar `clamp(26px, 9vw, 46px)`), aktywne w kolorze tuszu, nieaktywne jasnoszare.
3. **Zakładki** „Audio · Tekst · Dokończ wers”: zwykły tekst, aktywna podkreślona grubą kreską.
4. (Bez końca) **prostokąt wyboru wykonawców**: czarne kwadraciki z inicjałami, „Wykonawcy · 12 utworów”, wybór (np. „Wszyscy”), przycisk „Zmień”.
5. **Linijka info + poziomy**: po lewej „Utwór dnia #1 · 21 grudnia” albo „Seria 0 · rekord 0”, po prawej przyciski poziomów (na telefonie pod spodem). Aktywny poziom: czarne tło + kwadracik koloru.
6. **Gra** (bez ramki karty):
   - Audio: duża liczba długości fragmentu (np. „0,1 sekundy”) z trójkątnym znacznikiem nad falką (styl Songless), **falka dźwięku** (~56 słupków, wzór zależny od utworu; zablokowana część jasna, odblokowana czarna, odtwarzana w kolorze poziomu; podziałki w miejscach progów; „0 s … 15 s”), pod nią duży okrągły przycisk play z pierścieniem postępu w kolorze poziomu (w czasie grania ikona pauzy).
   - Tekst: duży cytat w cudzysłowie „…”, nowe słowo wskakuje animacją; pasek kresek postępu.
   - Wers: duży wers + luka w kolorze poziomu; jedna linijka objaśnienia podpowiedzi.
7. **Pole odpowiedzi** + „Pomiń (+0,4 s)”. W Dokończ wers: pole na całą szerokość, pod nim „Pomiń” i „Sprawdź”. Placeholdery: „Wpisz tytuł…”, „Brakujące słowa…”.
8. **„STRZAŁY”** (nagłówek) + „próba 3 z 6” / „koniec rundy”, pod spodem **historia jak lista utworów na tylnej okładce płyty**: numer (Big Shoulders), tekst próby, po prawej status (w Audio z długością fragmentu, np. „pudło · 0,5 s”). Puste wiersze z bladymi numerami, aktywny wiersz z kreską w kolorze poziomu. Lista podpowiedzi tytułów rozwija się w dół, nad historią.
9. Stopka źródła audio (prototyp): „Na razie lecą demówki z przeglądarki. Wrzuć swoje mp3”.

### 5.5 Okna (wyśrodkowane na ekranie)
- Ramka 2 px w kolorze tuszu, zaokrąglenie 6 px, bez cienia, krzyżyk w prawym górnym rogu, Esc zamyka.
- **Wynik:** okładka (czarny kwadrat z inicjałami, docelowo prawdziwa okładka), tytuł dużym wąskim krojem, „Wykonawca ft. X · Album”, kratki prób, seria/rekord, przyciski „Kopiuj wynik” i „Dalej: …”.
- **Zasady**, **Statystyki** (zagrane, seria dni, rekord serii; rekord trybu bez końca).
- **Potwierdzenie ostatniej próby.**

### 5.6 Karta „reveal” (Codzienna po rundzie)
Zamiast pola odpowiedzi: okładka 92 px, „Trafione w 2. próbie” / „Tym razem nie” z kwadracikiem, tytuł dużym krojem, wykonawca·album, przyciski „Pokaż wynik” i „Dalej: średni” / „Następny wers”.

### 5.7 Szerokości
- Kolumna treści max 540 px, wyśrodkowana. Boki na komputerze **zostają puste** (kod kolumn „Jak grać” / „Twoje wyniki” istnieje, ale jest wyłączony).
- Przetestowane: 320, 360, 390, 768, 1280, 1536, 1920 px – bez nachodzenia elementów i bez przewijania w bok.

---

## 6. Wybór wykonawców i albumów (tylko Bez końca)

Wzorowany na 47dle („Albumy · 137 piosenek / Wszystkie / Zmień”), z dodatkowym poziomem wykonawców.

- **Krok 1, „Wybierz wykonawców”:** siatka kart (2 kolumny na telefonie). Karta: czarna okładka z inicjałami; **lewa strona** (okładka + kółko w rogu) = zaznacz/odznacz wykonawcę (częściowo = kreska); **prawa strona** (przycisk strzałki przy nazwie) = przejdź do albumów. Podpis „2 alb. · 5 utw.”.
- **Krok 2, albumy wykonawcy:** kolejność: **albumy (od najnowszego) → Single → Featy**.
  - Single = utwory wykonawcy spoza albumów (kafelek „S”, „poza albumami”).
  - Featy = utwory innych, w których wykonawca gościnnie występuje (kafelek „ft.”, „gościnnie”).
  - Jeden utwór może być w dwóch grupach (np. singiel Ksero ft. Demo MC → „Single” Ksero i „Featy” Demo MC). Wystarczy zaznaczyć jedną z nich.
- Pasek „Zaznacz/Odznacz wszystko”, „← Wykonawcy”, licznik „7 utworów · 4 z 11 zaznaczonych”, przycisk „Zagraj”.
- Wybór filtruje losowanie **i** podpowiedzi tytułów. Zapamiętywany.

---

## 7. Udostępnianie wyniku

Tekst do schowka, np.:
```
bitdle · Audio 2026-12-21 · łatwy
🟥⬛🟩⬜⬜⬜
bitdle.pl
```
Dokończ wers: „X/3” + trzy linie kratek. Bez końca: „seria N”. Który nie pasuje: „🟩 1,8 s”.
Legenda: 🟩 trafione, 🟥 pudło, 🟨 dobry wykonawca, ⬛ pominięte, ⬜ niewykorzystane.

---

## 8. Dane (format)

```js
// utwór
{ title, artist, album /* brak = Single */, feat: ['Inny MC'], pos /* miejsce w topce */, preview, cover, link }
// fragment do trybu Tekst (≥15 słów)
{ title, artist, text }
// wers do Dokończ wers
{ title, artist, line, answer, next }
```
- Teksty i wersy: **krótkie fragmenty (1–2 wersy) wpisywane ręcznie**; prawa autorskie należą do autorów (prawo cytatu – do sprawdzenia przy większej skali).
- Prototyp ma wyłącznie **zmyślone** utwory demo (dźwięk generowany w przeglądarce) i zmyślone wersy.

### Zapis w przeglądarce (localStorage, prefiks `bitdle:`)
- `d:<data>:<tryb>:<poziom>`: wynik dnia (done, win, tries, w „Który nie pasuje” także t0 = start zegara),
- `d:<data>:wers`: trzy wersy dnia,
- `stats:<tryb>`: zagrane, wygrane, seria dni, najlepsza seria,
- `bestS:<tryb>:<poziom>`: rekord serii w Bez końca,
- `filter`: wybór wykonawców, `theme`: motyw.

---

## 9. Do zrobienia w Claude Code (poza prototypem)

1. Next.js + hosting (Vercel). Numer dnia i utwór dnia liczone na serwerze (strefa Europe/Warsaw).
2. Audio: podglądy 30 s z Deezer API przez własne API routes (linki wygasają – pobierać na świeżo) + link „Posłuchaj na Deezerze”. Podglądy są ze środka utworu, więc gra sama szuka w nich pierwszego bitu. SoundCloud Widget grałby od 0:00, ale jego regulamin wymaga pisemnej zgody dla stron o jednym gatunku lub wykonawcy, więc bez zgody go nie podpinamy. **Nie używać** YouTube z ukrytym playerem ani Spotify (zabraniają tego ich zasady).
3. Prawdziwe okładki zamiast czarnych kwadratów z inicjałami.
4. Baza utworów Otsochodzi i OKI z albumami, singlami i featami; filtr `banned`.
5. Fragmenty tekstów i wersy (ręcznie).
6. Globalny ranking (później).
