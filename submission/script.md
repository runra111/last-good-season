# Script for the video

The screen recording is `submission/video-screen.mp4`: 1 minute 43 seconds, no sound. Speak these lines yourself while it plays. Start each line at the time shown. Speak slowly; there is a short pause after each line.

Запись экрана без звука длится 1:43. Включите её и говорите своим голосом. Начинайте строку в указанное время. Говорите спокойно: после каждой строки есть небольшая пауза.

| Time | On the screen | Say this | Перевод |
| --- | --- | --- | --- |
| 0:01 | Seed trays | This is Last Good Season, a website for seed libraries. Stored seed slowly dies. In these trays, the seeds with a white root are still alive. | Это Last Good Season, сайт для библиотек семян. Семена при хранении медленно погибают. В этих лотках семена с белым корешком ещё живы. |
| 0:13 | The year moves to 2036 and back | I move the year, and more seeds die. The forecast uses a published equation. Here, four varieties have only one good season left. | Я двигаю год, и погибает всё больше семян. Прогноз считается по опубликованной формуле. Здесь у четырёх сортов остался только один хороший сезон. |
| 0:26 | Map of the plots | To save a variety, you must grow it again. But varieties of one crop must grow far apart, or they mix. | Чтобы спасти сорт, его нужно снова вырастить. Но сорта одной культуры должны расти далеко друг от друга, иначе они смешаются. |
| 0:37 | Two approval cards | So this library asks two others. Each one is a separate website with its own agents. The page asks me before it contacts them. | Поэтому эта библиотека спрашивает две другие. Каждая из них — отдельный сайт со своими агентами. Страница спрашивает меня, прежде чем связаться с ними. |
| 0:51 | Three maps, 7 of 9 and 9 of 9 | Now they agree on a plan. Alone, they save seven of nine varieties. Together, they save all nine. Each library checks its own plots. | Теперь они согласовали план. По отдельности они спасают семь сортов из девяти. Вместе — все девять. Каждая библиотека проверяет свои участки. |
| 1:04 | List of questions | The libraries are invented, but every question between the sites is real. | Библиотеки вымышленные, но каждый вопрос между сайтами настоящий. |
| 1:12 | A planting is refused | If someone plans a bad planting, the checker refuses it and says why. | Если кто-то предложит плохую посадку, проверка откажет и объяснит почему. |
| 1:20 | The assistant asks another library | I can also ask the agents. Without a key, a fixed script answers, not a language model. The page says this clearly. | Я могу спросить и агентов. Без ключа отвечает простой скрипт, а не языковая модель. Страница прямо об этом пишет. |
| 1:32 | The form for a new library | A new library fills in this form and gets its own agentic website. The code was made with Claude Code, under my direction. | Новая библиотека заполняет эту форму и получает свой агентный сайт. Код сделан с помощью Claude Code под моим руководством. |

About 190 words. Hard words: *variety* (ва-РАЙ-э-ти), *library* (ЛАЙ-бра-ри), *equation* (и-КВЕЙ-жн), *agentic* (эй-ДЖЕН-тик).

## Join your voice and the recording

```
python tools/mux.py my-voice.m4a
python tools/mux.py my-webcam.mp4 --camera
```

The second line also shows you in the corner. The script stops if the result is not under 2:00 and writes `submission/video-final.mp4`.

Скрипт сам проверит, что ролик короче двух минут. Правила просят, чтобы участник объяснял проект лично, поэтому синтетический голос использовать нельзя.
