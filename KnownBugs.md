# Known Bugs and Confusions

This file tracks all known bugs of this program.

---

- If a line is drawn from right to left, pressing right arrow key will make the ball go left. This is because the powered ball functionality is programmed to follow the direction in which the line id is increasing, not the time at which it is drawn.

- If the drawn loop is too small, the ball will not go around the loop because INDEX_THRESHOLD is actually larger than the index difference. To adjust, increase the threshold.

- INDEX_THRESHOLD is imperfect because sometimes if the ball does not have enough speed and fails to go around the loop and falls down, if the difference in index was too small, then the ball would pass through the lower track.

- Different lines block off objects because it is hard to determine when it should and when it shouldn’t.

- If the ball travels too quickly and flies off a slope and touches a segment far away, it will pass through it due to the index difference being much larger than the INDEX_THRESHOLD.

- Moving a line up and down quickly will cause whatever dynamic objects on it to tunnel and fall down.

- Note that all powered balls moving together when pressing the arrow key is NOT a bug. It is designed this way so that user can control many at once to achieve interesting effects. It also simplifies the logic of the code. This way, the code does not have to check all bodies to see which one is a powered ball.

- Powered ball only works on lines, not custom shapes. Custom shapes are made static so that user can design more kinds of tracks. However, given the complexity of figuring out the direction of applied force on the surface of a custom shape, force application is not available when the ball is on a custom shape. However, other application of force, like applying force along the direction of velocity, works.

- Applying force along the direction of velocity when not touching any segments sometimes feel like it has the wrong direction. This is because pressing right arrow is default to direction along velocity, while pressing left arrow is direction against velocity. So, it depends on the direction of the velocity. Somewhat confusing.

- When applying force along the direction of velocity when the ball is airborne, it can tunnel and pass through the tracks.

- If, when drawing a line, there are jitters and a lot of curves, the line will be very jagged. This results in the apply force to body to not work well since it applied force along the slope between two segments. Too many short segments mean a lot of change in force direction, resulting in inconsistent acceleration. Jagged does not mean zig zag here. Try shivering hand a bit while drawing a line, or drawing very slowly using the table's friction to interfere with dragging the mouse and you will see the effect. (This is also shown towards the end of the video).
