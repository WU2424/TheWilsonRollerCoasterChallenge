# Roller Coaster Challenge

**Roller Coaster Challenge** is a web-based physics game built with HTML, CSS, JavaScript, and Matter.js.

The Project lets users create and test simple roller coaster-style tracks using an interactive canvas. Users can draw tracks, add circles or carts, adjust physical settings such as gravity and friction, and try built-in challenge levels where a ball must travel from a start point to an end point.

This game runs on the web browser and does not require any download or server.

---

### Setup Instructions

Since this is a web application, setup is minimal:

1.  **Download/Clone**: Ensure you have the following core files in the same directory:
    -   `Project.html`
    -   `script.js`
    -   `style.css`
2.  **Dependencies**: The project uses **Matter.js** via a CDN. An active internet connection is required to load the physics engine when you open the file.
3.  **Run**: Run `Project.html` in any modern web browser (Chrome, Firefox, Edge, or Safari).

---

### How to Use

#### Drawing & Creating
-   **Draw Lines**: Click the `Line` button, then click and drag on the canvas to create a track segment. A popup will appear to let you set the friction for that piece of line.
-   **Free-hand Drawing**: Use the `Draw Shape` button to sketch continuous lines.
-   **Custom Polygons**: Click `Custom Shape`, then click multiple points on the canvas. The shape will close when you finish.
-   **Add Physics Objects**: 
    -   Click `Circle` and then click on the canvas. You can customize radius, mass, and friction in the modal.
    -   Check the `Powered` box in the Circle modal if you want to control it with your keyboard.
    -   Click `Create Cart` to spawn a pre-built cart with wheels.

#### Tools
-   **Move Line**: Click `Move Line`, then click and drag existing track segments to reposition them.
-   **Delete Line**: Click `Delete Line` and click near a track segment to remove it.
-   **Gravity**: Change the value in the `Gravity` input field to instantly affect the world's physics.
-   **Clear All**: Use the red `Clear All` button to wipe the canvas clean.

#### Challenge Mode
1.  Click `Challenge Mode: OFF` to toggle it `ON`.
2.  Select a level from the dropdown menu (e.g., "Simple Drop", "The Jump").
3.  Identify the **Green Zone** (Start) and **Red Zone** (Goal).
4.  Draw a track that connects the start to the goal, avoiding any black obstacles.
5.  Click `Spawn Ball` to drop the challenge ball from the start zone.
6.  If you fail, click `Reset Challenge` or redraw your track and spawn a new ball.

---

### Controls Summary
-   **Left Mouse Button**: Interact with UI, draw tracks, and place objects.
-   **Arrow Left / Right**: Drive "Powered" circles.
-   **Keyboard Input**: Used for entering values in modals (Radius, Mass, Gravity, etc.).

---

### Project Structure
-   `Project.html`: The main interface and structure.
-   `script.js`: The physics engine integration and game logic.
-   `style.css`: Visual styling and layout.

---
Enjoy the game!