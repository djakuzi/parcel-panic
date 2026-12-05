# Сайт документации

Docusaurus читает корневые Markdown. config — repo, branch, slug и build metadata; navigation — каталог sections, reading order, автогенерация sidebar; components/home — карточки и недавние документы; hooks/theme — режим и прогресс чтения, переключение версий, исходник и копирование Markdown. Styles разделены по ответственности. Legacy slug сохраняет прежние публичные маршруты; новые документы обнаруживаются автоматически. Никаких копий Markdown в исходниках приложения: pp-documents.json генерируется при сборке для локального копирования и поиска маршрута между ветками.

Локально: cd apps/documentation, npm ci, npm run dev, npm run typecheck, npm run build, npm run test:site. DOCS_VARIANT=development меняет base URL, не checkout; DOCS_SOURCE_REF задаёт ветку исходника. При публикации CI собирает обе ветки из зафиксированных SHA. Раздельные поисковые индексы. [Публикация](../../project/workflow/sections/deployment.md).


По образцу Blind 2346d3d: README и CONTRIBUTING содержат обзоры; remark/overviewCards оформляет ненумерованные списки ссылок карточками, сохраняя порядок инструкций. Проверяются desktop/mobile маршруты и отсутствие горизонтального overflow. Логотип использует существующий SVG Parcel Panic.
