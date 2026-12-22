# Rules
- The server entry point is server.js in the repository root.
- Static files (HTML, CSS, JavaScript, images) are in the public folder.
- The front end uses plain HTML, CSS and JavaScript. No frameworks.
- The server uses Node.js with Express.
- Keys and passwords are read from environment variables and are never
written in the code.
- The .env file and the node_modules folder are never committed.
- Each task ends with a commit and a push.
- Never use git reset or force push.

# Project Proposal
Name: RPS: Tower of ROCK
Group Members: Sean Persicano
Intended Users: Peoplewho enjoy rougue-like, deck-building card games.
Main User Flow:
User will enter the website
User will be given the goals of the game, which include: beating enemies with your deck (while the enemies slowly get stronger the further you get), improving your deck through upgrades and shops, reaching the final boss and defeating them without dropping to 0 Hit Points(HP)
The user will be given the basics of what each card type accomplishes (rock hits the hardest, scissors hits less hard normally and is better against shields, paper hits the weakest(if at all) and provides shields/defenses to the player)
Server Routes: Users will input a nickname once they finish a game to be displayed on a leaderboard, and will only be asked to input if they would want to be placed on the leaderboard. Leaderboard will be displayed to all users with the information of who hs beaten the game and what was in their deck when they were finished.
Minimum Version: Front-end: One working 'tower' (simple) that has the user progress through a pre-determined set of options that will each have their own influence on the user will progress. Server: that one game will have a leaderboard that can keep track of who has completed the game, and have a user-assigned name to go along with their deck, that will be visible to anyone who has completed the game. A timer may also be included to track the speed of the clear.
Deployment: this game will be hosted on a website that will be deployed on Vercel using a public URL.
Additional Features: A how-to-play button that can be referenced at any point and goes over what each card type is best at, how enemies function, and how shops/upgrade points work, a way to add randomness by having a tower with random 'foors' instead of preset ones, items that can be used to before selecting their card for the turn to help the player in more troublesome situations
Advanced Features: Users will be able to save their ongoing game to continue at a later point if they need to leave the website. The leaderboard will use a database to store the high scores and to be displayed to users.
Main Technical Risk: DDOS attack can be “solved” with offline functionality. If the database were to be at risk of a hack, I should ensure that no important information is stored within it, or ensure that any crucial information is properly encrypted.
Main Screen: The main screen, the screen the website will start at, will have a start button and the title of the game above the start button. If time allows, a how-to-play button will be added under the start with the information mentioned above.

Application requirements
Every project must meet all three requirements.

Front end. The application has an interactive user interface built with HTML, CSS and JavaScript.
Server. The front end sends requests to at least one route on the group's Express server and displays the response. The server rejects empty, oversized and malformed input, and the front end displays an error message.
Deployment. The application is deployed on Vercel at a public URL, redeploys on every push to the GitHub repository, and is usable at phone and laptop screen sizes.