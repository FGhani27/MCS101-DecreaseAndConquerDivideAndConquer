# Divide and Conquer dan Decrease and Conquer

Halaman statis untuk mempelajari **Divide and Conquer** dan **Decrease and Conquer**: definisi, langkah, penerapan, studi kasus, perbedaan pola rekursi, dan grafik waktu dari simulasi yang benar-benar dijalankan di peramban. Kedua nama strategi itu tidak diterjemahkan.

A static page for studying **Divide and Conquer** and **Decrease and Conquer**: definitions, steps, applications, case studies, the difference in recursion pattern, and timing charts from simulations that really run in the browser. Those two strategy names stay in English.

## Cara membuka / How to open

Tidak ada build dan tidak ada server wajib. Buka `index.html` di peramban.

No build step and no server is required. Open `index.html` in a browser.

Bahasa Indonesia adalah bawaan. Tombol **EN** / **ID** di kanan atas mengganti bahasa. Pilihan disimpan di peramban. **Mode gelap** / **Dark mode** mengganti tema terang dan gelap; kalau belum pernah dipilih, halaman mengikuti preferensi sistem.

Indonesian is the default. The **EN** / **ID** control at the top right switches language and stores the choice. **Dark mode** / **Mode gelap** switches themes; if you have not chosen one yet, the page follows the system preference.

## Isi halaman / What is on the page

1. **Definisi.** Subpersoalan saling bebas, relasi `T(n) = aT(n/b) + f(n)` dengan `a ≥ 2`, dan bentuk Master Theorem yang dipakai di halaman ini.
2. **Tiga langkah.** Divide, conquer, combine.
3. **Empat penerapan Divide and Conquer**, masing-masing dengan animasi langkah dan studi kasus:
   - Merge sort — `T(n) = 2T(n/2) + Θ(n) = Θ(n log n)`
   - Convex hull — dua hull digabung lewat garis singgung atas dan bawah, total `Θ(n log n)`
   - Min–max — `T(n) = 2T(n/2) + Θ(1) = Θ(n)`, dan untuk `n = 2^k` tepat `3n/2 − 2` perbandingan
   - Closest pair — `T(n) = 2T(n/2) + O(n) = Θ(n log n)` setelah titik terurut
4. **Decrease and Conquer.** Definisi, dua tahap (**decrease** lalu **conquer**), dan tiga varian dengan animasi. Binary search dan Euclid punya studi kasus:
   - Decrease by a constant — insertion sort, `T(n) = T(n−1) + Θ(n) = Θ(n²)` pada kasus terburuk
   - Decrease by a constant factor — binary search, `T(n) = T(n/2) + Θ(1) = Θ(log n)`; perpangkatan `x^n = (x^(⌊n/2⌋))^2` adalah contoh yang sama
   - Decrease by a variable size — Euclid, `gcd(a, b) = gcd(b, a mod b)`
5. **Pola rekursi.** Divide and conquer menumbuhkan pohon (`a ≥ 2`). Decrease and conquer hanya satu subpersoalan, jadi rekursinya rantai.
6. **Memilih strategi.** Wizard mengklasifikasi persoalan dari jumlah cabang dan cara ukurannya menyusut. Delapan contoh di bawahnya sudah diberi keputusan, termasuk yang sering salah dikira divide and conquer.
7. **Grafik waktu.** Simulasi menjalankan algoritma pada beberapa ukuran `n` dan menggambar waktu median.

1. **Definition.** Independent subproblems, the recurrence `T(n) = aT(n/b) + f(n)` with `a ≥ 2`, and the Master Theorem cases used on the page.
2. **Three steps.** Divide, conquer, combine.
3. **Four Divide and Conquer applications**, each with a step animation and a case study:
   - Merge sort — `T(n) = 2T(n/2) + Θ(n) = Θ(n log n)`
   - Convex hull — two hulls joined by an upper and a lower tangent, `Θ(n log n)` overall
   - Min–max — `T(n) = 2T(n/2) + Θ(1) = Θ(n)`, and exactly `3n/2 − 2` comparisons when `n = 2^k`
   - Closest pair — `T(n) = 2T(n/2) + O(n) = Θ(n log n)` after the points are ordered
4. **Decrease and Conquer.** The definition, the two stages (**decrease**, then **conquer**), and three variants with animations. Binary search and Euclid include a case study:
   - Decrease by a constant — insertion sort, `T(n) = T(n−1) + Θ(n) = Θ(n²)` in the worst case
   - Decrease by a constant factor — binary search, `T(n) = T(n/2) + Θ(1) = Θ(log n)`; exponentiation `x^n = (x^(⌊n/2⌋))^2` is the same pattern
   - Decrease by a variable size — Euclid, `gcd(a, b) = gcd(b, a mod b)`
5. **Recursion patterns.** Divide and conquer grows a tree (`a ≥ 2`). Decrease and conquer keeps a single subproblem, so the recursion is a chain.
6. **Choosing a strategy.** The wizard classifies a problem from the number of branches and how the size shrinks. Eight worked examples underneath already have a decision, including cases that are often mislabeled as divide and conquer.
7. **Timing charts.** The simulation runs the algorithms at several sizes of `n` and plots the median time.

## Membaca animasi / Reading the animations

Tombol **Putar / Play** memajukan langkah. **Langkah / Step** maju satu tahap. **Acak / Shuffle** membuat masukan baru. **Ulangi / Replay** kembali ke awal. Kalimat di bawah gambar menjelaskan apa yang sedang terlihat, tanpa indeks atau simbol. Satu kalimat tetap di bawah legenda warna, “Cara membaca”, supaya gambarnya bisa dibaca sebelum animasi dijalankan. Saat merge sort menggabungkan, baris atas adalah potongan sumber dan baris bawah adalah hasil yang sedang ditulis.

**Play** advances the steps. **Step** moves one stage. **Shuffle** builds a new input. **Replay** returns to the start. The sentence under the picture says what is on screen, without indices or symbols. A standing “How to read it” line under the color legend explains the picture before the animation runs. While merge sort is merging, the top row is the source and the bottom row is the result being written.

## Membaca grafik / Reading the charts

| Percobaan | Algoritma | Pembanding | Bentuk yang diharapkan |
| Experiment | Algorithm | Baseline | Shape to expect |
| --- | --- | --- | --- |
| Merge sort | Θ(n log n), pohon seimbang | Insertion sort, decrease by a constant, Θ(n²) | Insertion sort menanjak jauh lebih curam |
| Convex hull | Θ(n log n) | Jarvis march, Θ(nh). Titik di lingkaran sehingga h = n | Jarvis menjadi kuadratik dan tertinggal |
| Min–max | Θ(n), rekursif | Satu pemindaian, Θ(n) | Waktu dinding bisa mirip, atau pindai lebih cepat |
| Closest pair | Θ(n log n) | Semua pasangan, Θ(n²) | Naif bisa menang di n kecil, lalu tersusul |
| Binary search | Θ(log n), satu cabang | Pencarian linier, Θ(n) | Linier menanjak, binary search hampir datar |
| Euclid | Sisa bagi, decrease variabel | Pengurangan berulang, Θ(n), pada pasangan (n, n−1) | Pengurangan menanjak linier |

Garis putus-putus adalah model (`n log n`, `n²`, atau `n`) yang diskalakan supaya dekat dengan data. Skala itu bukan prediksi milidetik. **Skala log** membuat kedua kurva tetap terbaca ketika kurva kuadratik melonjak.

Dashed lines are a model (`n log n`, `n²`, or `n`) scaled to sit near the measurements. That scale is not a millisecond forecast. The **log scale** keeps both curves readable when the quadratic one shoots up.

Dua hal yang mudah salah baca:

- **Minimum–maksimum.** Kedua algoritma linier. Di JavaScript, pemindaian satu kali sering lebih cepat dalam milidetik karena tidak membayar panggilan rekursif. Keuntungan divide and conquer ada pada *jumlah perbandingan* (`3n/2 − 2` lawan `2n − 2` pada data menaik). Grafik kedua, yang muncul setelah simulasi min–max, menunjukkan jumlah itu. Strategi yang tepat bergantung pada model biaya: kalau yang dihitung adalah perbandingan, pecah dua. Kalau yang diukur adalah loop di mesin ini, pemindaian bisa lebih murah tanpa menjadi lebih hemat perbandingan.
- **Membagi dua.** Binary search memotong domain menjadi dua tetapi hanya mengunjungi satu sisi. Itu decrease by a constant factor, `T(n) = T(n/2) + Θ(1)`, bukan divide and conquer. Perpangkatan `x^n = (x^(⌊n/2⌋))^2` juga satu subpersoalan. Dua panggilan rekursif yang menghitung nilai yang sama mengubahnya menjadi `Θ(n)`.

Two easy misreadings:

- **Minimum–maximum.** Both algorithms are linear. In JavaScript a single scan is often faster in milliseconds because it does not pay for recursive calls. Divide and conquer wins on the *comparison count* (`3n/2 − 2` versus `2n − 2` on ascending data). The second chart, shown after the min–max simulation, plots those counts. The fitting strategy depends on the cost model: if comparisons are what you count, split in two. If you are timing a loop on this machine, the scan can be cheaper without using fewer comparisons.
- **Cutting in half.** Binary search cuts the domain in two but visits only one side. That is decrease by a constant factor, `T(n) = T(n/2) + Θ(1)`, not divide and conquer. Exponentiation `x^n = (x^(⌊n/2⌋))^2` is also one subproblem. Two recursive calls that compute the same value turn it into `Θ(n)`.

Convex hull di laboratorium memakai titik pada lingkaran dengan sengaja. Di dalam persegi, jumlah titik hull `h` biasanya kecil, dan Jarvis (`Θ(nh)`) bisa terlihat cepat. Distribusi masukan adalah bagian dari analisis.

The hull experiment uses points on a circle on purpose. Inside a square the hull size `h` is usually small, and Jarvis (`Θ(nh)`) can look fast. The input distribution is part of the analysis.

## Berkas / Files

```
index.html          halaman
css/styles.css      tema terang dan gelap
js/algorithms.js    merge sort, insertion sort, min-max, hull, closest pair
js/viz.js           animasi langkah
js/bench.js         pengukuran waktu dan tabel
js/chart.js         grafik kanvas
js/i18n.js          teks dinamis ID/EN
js/app.js           tema, bahasa, wizard
favicon.svg
```

Algoritma di `js/algorithms.js` dipakai bersama oleh animasi dan laboratorium. Hull Divide and Conquer dicek terhadap monotone chain, closest pair terhadap pemeriksaan semua pasangan, dan min–max terhadap rumus `3n/2 − 2` pada ukuran pangkat dua.

The routines in `js/algorithms.js` are shared by the animations and the laboratory. The divide-and-conquer hull was checked against a monotone chain, closest pair against the all-pairs search, and min–max against `3n/2 − 2` on powers of two.

## Referensi yang mendasari pola ini / Where the patterns come from

- Merge sort, pasangan terdekat, dan Master Theorem: bentuk standar di buku algoritma seperti CLRS.
- Convex hull Divide and Conquer: Preparata & Hong, menggabungkan dua hull dengan garis singgung.
- Taksonomi Decrease and Conquer (berkurang tetap, berkurang dengan faktor, ukuran variabel): Anany Levitin.

- Merge sort, closest pair, and the Master Theorem: the standard forms in algorithm textbooks such as CLRS.
- Divide-and-conquer convex hull: Preparata & Hong, merging two hulls by tangents.
- The decrease-and-conquer taxonomy (constant, constant factor, variable size): Anany Levitin.
