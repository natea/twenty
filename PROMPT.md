use the fabro-create-workflow skill to make a workflow that:

  0) inspect the code and documentation by reading the source code and looking at the documentation via
  context7 MCP

  1) based on this inspection, reverse engineer the software capturing the complete specifications and all
  the features (written using openspec)

  2) install the software locally, including setting up any necessary .env files or API keys
look for a setup dev environment shell script or instructions to make sure the environment is set up properly.

  3) write a comprehensive e2e browser testing suite to simulate a human testing out all the core
  functionality of the software. Capture screenshots and recordings and put them in clearly labeled folders
  grouped by core areas of functionality or user persona. 
  
  4) if there is a seed data file, load that demo data 
  into the database so there is data to test against, and if there is no seed data, then generate it synthetically.
nx run twenty-server:"database:reset":seed
nx run twenty-server:command-no-deps workspace:seed:dev

  5) create an architectural diagram for how the software is technically architected, and process flow
  diagrams for common user workflows using Excalidraw.

  6) eventually deploy the software to something like Vercel or Google Cloud Run where it can be further
  tested and evaluated by a human (but let's wait on this step for now. just include it as a TODO item)

  This particular software is advantageous in this regard in that it already has its documentation on
  context7, and it has a MCP config for inspecting the database and running tests using playwright. we can
  either utilize playwright or explore other browser-based testing tools such as agent-browser from vercel or
  vibium.
