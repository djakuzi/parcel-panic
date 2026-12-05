export const sections = [
  { dir: 'docs/apps/client', title: 'Клиент', group: 'Приложения', description: 'Vue, Core, Match и интерфейс' },
  { dir: 'docs/apps/documentation', title: 'Сайт документации', group: 'Приложения', description: 'Docusaurus и публикация' },
  { dir: 'docs/engine', title: 'Engine', group: 'Игровые модули', description: 'Физика, время и рендеринг' },
  { dir: 'docs/game', title: 'Game', group: 'Игровые модули', description: 'Симуляция, механики и баланс' },
  { dir: 'docs/project/code', title: 'Код проекта', group: 'Разработка', description: 'Общий tooling и проверки' },
  { dir: 'docs/project/workflow', title: 'Процесс работы', group: 'Разработка', description: 'Git, ADR, CI/CD' },
  { dir: 'docs/project/agents', title: 'AI-агенты', group: 'Разработка', description: 'Три плагина и инструкции' },
  { dir: 'docs/project/projectState', title: 'Состояние проекта', group: 'Разработка', description: 'Результаты, ограничения и roadmap' },
];
export const groups = [...new Set(sections.map(s => s.group))];
