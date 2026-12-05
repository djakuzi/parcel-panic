# Core

Клиентская инфраструктура: клавиатура, DOM, storage, clipboard, audio и Trystero transport. Core не зависит от Match, Game, Engine или App. Транспорт отвечает за соединение и сырой payload; проверка ролей, лимитов, входящих сообщений и таймаутов принадлежит Match. Trystero разрешён только внутри адаптера.
