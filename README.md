# Ask the 8 ball

Type a yes or no question, then tap the ball, press Shake or Space, or shake your phone. The ball spins fast, slows down and stops on an answer, which you can share as a picture. You can also drag it anywhere on the screen: it rolls under your finger and drifts back when you let go.

Live at https://ask-the-8-ball.vercel.app.

There is nothing to install or build. To run it on your computer, start `python3 -m http.server` in this folder and open http://localhost:8000.

- `ball.js`: how it all works. To change what the ball can say, edit the `ANSWERS` list at the top.
- `style.css`: colours, type and layout.
- `gloss.webp` and `eight.webp`: the ball's reflections and its 8, cut from one photo-style picture so the ball can turn under its reflections.
- `preview.jpg`: the picture chat apps show for the link.

Phone shaking needs the page to be served over https, and iPhones ask for permission first.
