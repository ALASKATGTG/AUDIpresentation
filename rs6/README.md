# Audi RS 6 Avant performance

[Открыть на GitHub Pages](https://alaskatgtg.github.io/AUDIpresentation/rs6/)

Интерактивная презентация Audi RS 6 поколения C8. Страница работает без сборки, бэкенда и запросов к сторонним CDN. Для локального запуска выполните `python -m http.server 8000` в корне репозитория и откройте [локальную страницу](http://localhost:8000/rs6/).

## Управление

- [Обзор](https://alaskatgtg.github.io/AUDIpresentation/rs6/#overview) открывает презентацию. Разделы переключаются через меню, кнопки со стрелками и свайпы.
- [Осмотр кузова](https://alaskatgtg.github.io/AUDIpresentation/rs6/#model) поддерживает вращение мышью и пальцем. Колесо мыши, жест двумя пальцами и кнопки «+» и «−» меняют масштаб. Двойной щелчок возвращает исходный ракурс. При фокусе на модели работают стрелки клавиатуры.
- В разделе [Динамика](https://alaskatgtg.github.io/AUDIpresentation/rs6/#performance) можно остановить разгон и запустить его заново. При системной настройке «Уменьшение движения» разгон запускается вручную. Звук синтезируется через Web Audio API только после нажатия кнопки звука.
- [Характеристики](https://alaskatgtg.github.io/AUDIpresentation/rs6/#specs) содержат ссылку на технические данные Audi.

## О модели и данных

Кузов, остекление, фары, диски и другие детали смоделированы в `model.js`. Это авторская стилизация экстерьера, без салона и заводской CAD-геометрии. `showroom.js` отвечает за освещение, материалы и камеру. Без WebGL 2 используется серия из 36 ракурсов той же машины в `assets/orbit.webp`, с вращением по горизонтали и масштабированием.

Разгон и звук двигателя служат иллюстрацией. Первая сотня занимает 3,4 секунды, дальше время сжато. Моменты переключений и обороты приблизительные. Для версии performance указаны стандартные 280 км/ч и 305 км/ч с опциональным пакетом RS Dynamic plus.

- [Технический паспорт Audi RS 6 Avant performance](https://uploads.audi-mediacenter.com/system/production/car_motorizations/1370/file_en/166de9727de38a5c299b6abc81e611a4b7b28256/eTD-Audi-RS6-Avant-performance-TFSI-463kW_241008.pdf)
- [Audi MediaCenter о пакетах RS Dynamic и RS Dynamic plus](https://www.audi-mediacenter.com/de/der-audi-rs-6-avant-und-der-neue-rs-6-avant-performance-12345/das-fahrwerk-12352)
- [Лицензии Onest и Three.js](assets/LICENSES.txt). Файл `assets/engine.js` содержит локальную сборку Three.js r180 с функцией mergeGeometries.
 
Независимая презентация. Названия и логотипы Audi принадлежат их правообладателям.

## Иллюстрации

Для обложки и раздела характеристик использован встроенный генератор изображений ChatGPT. Оба изображения сохранены в WebP. Второе использует первое как визуальный образец.

<details>
<summary>Промпт для assets/avant.webp</summary>

Use case: ads-marketing. Create a cinematic landscape automotive photograph, 2K widescreen 16:9 composition, factory Audi Sport global luxury launch campaign. Full bleed photograph ONLY without any design, advertising typography or borders. Dramatic low camera dynamic rolling shot of a real 2024 Audi RS 6 Avant performance, C8 wide-bodied station wagon. EXACT FRAMING: the entire car including wheels is located on the RIGHT TWO THIRDS of this wide image, facing towards the LEFT in a strong, LOW front 3/4 view with a very clear side view of the long wagon, plenty of the big grille. Its leftmost bumper at x=36%, rightmost tail at 94%, roof y=29%, tire contact y=75%. No cropping. Give the LEFT THIRD very dark, uncluttered negative space (for later typography, no text now), also some clear space below and dark air above. Stunning glossy silver gray Daytona grey pearl paint with sculptural, bright silver-white softbox highlights on the creases and muscular fenders, deep graphite shadow, beautifully detailed black honeycomb grille and accurate four chrome Audi rings; a small central black european show plate reads exactly "RS 6" in white, RS front bumper, sharp segmented illuminated white LED headlights, tinted glass, black roof rails, 22 inch dark machined alloy rims, red brake calipers. Razor sharp clean car body against a dark charcoal industrial concrete highway tunnel at blue hour. It is in motion: blurred wheels, stretched streaks of deep crimson red tail-light trails running mostly horizontally through the middle right background behind the car, a few soft cool white speed streaks at a diagonal in the background ceiling. A subtle red light reflection along the lower car flank. Textured slightly damp dark asphalt road beneath, streaky directional motion blur with muted red light reflected under rear, very deep shadows. Restrained color grade with neutral cold silvery steel hues, very dark black and red, absolutely no other vehicles. High contrast and expensive atmospheric realism. No text overlays, no poster, no frame, no people, no graphics, no watermark.

</details>

<details>
<summary>Промпт для assets/rear.webp</summary>

Use case: ads-marketing. Generate a second hero photo in the same Audi RS6 campaign. Use the reference as the exact vehicle style, paint and location only. New camera, completely new view. Ultra wide landscape 16:9 automotive luxury photography. Now the camera is BEHIND the car looking at a spectacular REAR 3/4 VIEW, tight dramatic close-up of the rear of the silver Daytona gray Audi RS6 Avant performance C8 on the RIGHT of the image, its front facing to the right, continuing out past the right edge. Car is angled so you can also see some of the long right flank of the station wagon as it races away in the dark night highway tunnel. Focus on the glowing crimson segmented angular red LED taillights, the four chrome Audi rings, small red RS6 badge, a black european show plate reading exactly "RS 6", dark rear window, big oval exhausts each side low down and diffuser. Vehicle very large, fills the RIGHT 60% of the photo. The left 40% is VERY DARK negative space fading into black from some red speed light trails in the background, no bright details here, ample space for later text. Damp road with stretched reflections. Cold graphite charcoal cinematic neutral color-grading with vivid tail light red, striking bright white silver paint reflections, expensive and realistic. Full bleed photograph ONLY. No other cars, no people, no graphics, no overlay, no added text.

</details>
