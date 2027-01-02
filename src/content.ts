/* ------------------------------------------------------------------
   Everything you are likely to edit lives in this file.
   ------------------------------------------------------------------ */

export const profile = {
  name: 'Harsh Javeri',
  intro: 'I build robots, teach cameras to judge what they see, and wire up the electronics in between. Final-year Robotics and AI, MGM JNEC.',
  timeZone: 'Asia/Kolkata',
  timeLabel: 'India',

  // The address visitors will see. While it is empty, the contact section points to GitHub instead.
  email: 'javeriharsh@gmail.com',
  github: 'https://github.com/harshjaveri',
  // Leave a link empty and it stays off the page.
  linkedin: '',
  resume: '',
}

export const hero = {
  droneNote: 'My quadcopter, drawn live from its SolidWorks file.',
  mouse: 'Move your mouse and it follows.',
  touch: 'Tap anywhere and it flies there.',
  droneAlt: 'Quadcopter with trussed arms, silver motors and a green battery',
}

export const about = {
  statement: 'I like the moment code leaves the screen and something moves.',
  body: 'A robot sets off across a room. A gate swings and a faulty pen leaves the line. A card taps, and a name lands in the register. Different machines, same three jobs: sense, decide, act. I want to understand all three, from the bracket in SolidWorks to the code on the board.',
  /** One project per row. The name and link come from the project with that slug. */
  loop: [
    { slug: 'smart-robot', sense: 'Camera, depth and LiDAR', decide: 'Is this the object I was asked for?', act: 'Drives up to it, or says it is not there' },
    { slug: 'delivery-drone', sense: 'Motion sensors, compass and cameras', decide: 'Where am I, and is the way clear?', act: 'Delivers and flies home' },
    { slug: 'two-drones', sense: 'Cameras and a laser scanner', decide: 'Which room is left, and whose is it?', act: 'Search together, land apart' },
    { slug: 'ros2-navigation', sense: 'LiDAR scans', decide: 'Nav2 plans the route', act: 'Drives to the goal' },
    { slug: 'quality-inspection', sense: 'IR sensors and a camera', decide: 'Image classifier says good or bad', act: 'Servo gate accepts or rejects' },
    { slug: 'document-intelligence', sense: 'A question and a stack of PDFs', decide: 'Finds the passages that match', act: 'Answers and cites the source' },
    { slug: 'rfid-attendance', sense: 'RFID card taps', decide: 'Checks the name and the open session', act: 'Sends the list on Telegram' },
  ],
}

export type Project = {
  slug: string
  title: string
  category: string
  /** Leave out if undecided: the card simply shows no year. */
  year?: string
  summary: string
  image: string
  alt: string
  /** Shown under the main image on the project page. */
  imageNote: string
  overview: string[]
  steps: { title: string; text: string }[]
  /** Optional: how the build is tested. */
  testing?: { title: string; text: string }[]
  facts?: { value: string; label: string }[]
  stack: string[]
  credit?: string
  repo?: string
  demo?: 'nav' | 'explode'
  /** A playable simulation. It opens the project page. `first` is the flight shown first. */
  sim?: { kind: 'house' | 'delivery' | 'search'; first?: string }
  /** Puts a "Simulation only" mark on the card and the page. */
  simOnly?: boolean
  /** Copied from the project's README, limits included. */
  results?: { columns: string[]; rows: string[][]; notes: string[] }
  limits?: string[]
  /** public/video/<file>.mp4 with a still picture <file>.webp beside it. */
  video?: { file: string; note: string }
  /** Other people's work used in the project. */
  credits?: { what: string; who: string; licence: string; url?: string }[]
  /** large: full width at the top. medium: half width. Otherwise small. */
  size?: 'large' | 'medium'
  /** Text row under the main grid instead of a card. */
  minor?: boolean
}

const illustration = 'Rendered illustration of the idea, not a photo of the build.'

export const projects: Project[] = [
  {
    slug: 'smart-robot',
    title: 'Smart navigation robot',
    category: 'Robotics simulation',
    summary: 'Type “go to the red chair”. The robot searches the house with its camera, finds the chair and drives there.',
    image: 'robot',
    alt: 'House plan in 3D with a small robot, its green field of view, and labels on the objects it has found',
    imageNote: 'The browser simulation on this page.',
    size: 'large', simOnly: true, sim: { kind: 'house' },
    overview: [
      'You name a thing, and a simulated TurtleBot3 goes looking for it. It remembers what it has passed, so the next search can start from memory.',
      'If it cannot confirm a match, it says so and stops.',
    ],
    steps: [
      { title: 'Listen', text: 'The sentence is reduced to a colour and a name.' },
      { title: 'Remember', text: 'If it has already seen a match, it looks again from a few metres away, then drives up.' },
      { title: 'Search', text: 'Otherwise it visits a list of spots in the house and turns at each one while an object detector checks the camera picture.' },
      { title: 'Check twice', text: 'Something new must look right again from a clearly different side before the robot drives up to it.' },
      { title: 'Drive', text: 'Nav2 plans the path, drives it and avoids obstacles.' },
      { title: 'Admit it', text: 'If the laser scan stops matching the map, it says “I am lost” and stops.' },
    ],
    results: {
      columns: ['Scored series, one house', 'Before the fixes', 'After the fixes'],
      rows: [['Objects found, 20 runs', '20', '20'], ['Missing objects handled correctly, 5 runs', '5', '4'], ['Total', '25 of 25', '24 of 25']],
      notes: [
        'The final score is one lower than before the fixes. In the failed run the robot called a black marble table a piano. That mistake is not solved.',
        'Six tests with a wrong start position: 6 of 6 handled correctly. Ten commands with wheel slip: 10 of 10.',
      ],
    },
    limits: ['Tested in a simulator only, never on a real robot.', 'Tested in one house.'],
    video: { file: 'red-chair', note: 'One real run in the simulator, at 1.7x speed. No sound.' },
    stack: ['ROS 2 Humble', 'Nav2', 'Gazebo', 'OWLv2', 'Python'],
    credits: [
      { what: 'OWLv2 base detector', who: 'Google', licence: 'Apache 2.0' },
      { what: 'TurtleBot3 model and house, changed', who: 'ROBOTIS', licence: 'Apache 2.0' },
      { what: 'VisitorChair (recoloured), Sofa, Refrigerator, LampAndStand', who: 'OpenRobotics, Gazebo Fuel', licence: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
      { what: 'cafe_table, first_2015_trash_can, table_marble', who: 'Gazebo’s model collection', licence: 'CC BY 3.0', url: 'https://creativecommons.org/licenses/by/3.0/' },
      { what: 'Suitcase1, Fire Extinguisher', who: 'OpenRobotics, Gazebo Fuel', licence: 'CC0 1.0' },
      { what: 'three.js, draws the browser simulation', who: 'three.js authors', licence: 'MIT', url: 'https://threejs.org' },
    ],
    repo: 'https://github.com/harshjaveri/Smart-navigation-robot',
  },
  {
    slug: 'delivery-drone',
    title: 'GPS-free delivery drone',
    category: 'Drone simulation',
    summary: 'A quadcopter carries a package past walls and pillars without GPS, drops it on a marked pad and flies home.',
    image: 'delivery',
    alt: 'Green drone flying between grey walls and pillars, with a marked landing pad ahead',
    imageNote: 'A recorded simulator flight, replayed on this page.',
    size: 'large', simOnly: true, sim: { kind: 'delivery', first: 'normal' },
    overview: [
      'With no GPS, the drone has to work out where it is from its own sensors, and small errors add up with every metre.',
      'So it cross-checks itself along the way. When it has nothing left to trust, it stops and lands instead of guessing.',
    ],
    steps: [
      { title: 'Locate', text: 'A Kalman filter joins the motion sensors, compass, optical flow and depth outlines.' },
      { title: 'Fix the compass', text: 'The home pad is lined up with the map. Its angle in the picture at take-off shows the true heading.' },
      { title: 'Feel the wind', text: 'The accelerometer feels every push except gravity. Take away the rotors’ own push and what is left is wind, so the drone leans into it.' },
      { title: 'Find a way', text: 'Depth pictures draw a map, and A* plans a route with room to spare.' },
      { title: 'Find the pad', text: 'The pad is found by its printed tag (ArUco), with no neural network.' },
      { title: 'Stop in doubt', text: 'It stops and looks at the nearest obstacle. If that doesn’t help, it lands.' },
    ],
    results: {
      columns: ['Test, on sites the code had never seen', 'First version', 'This version'],
      rows: [['Normal sites', '60 of 60', '60 of 60'], ['Strong wind, 2 to 12 m/s', '3 of 8, 2 crashes', '8 of 8'], ['20 m square with a bad compass, drift under 1 m', '12 of 20', '20 of 20'],
        ['Blank floor with nothing to see motion by', '0 of 8, 5 crashes', '3 of 8, no crash, 5 landed early'], ['Home pad laid crooked, middle drift', '0.23 m', '0.67 m, worse']],
      notes: ['A flight passes only if the package and the drone both land within 25 cm of the middle of their pads.', 'The wind and floor tests have only 8 flights each: a strong hint, not proof. Blank floors are still its weak spot.'],
    },
    limits: ['Simulation only. Nothing here has flown on real hardware.', 'Obstacles stand still, and the map is one flat slice at 2 m height.', 'Sensors, wind and motors are simple models. No motor is chosen yet, so the thrust is an assumption.'],
    video: { file: 'delivery', note: 'Recorded simulator flights. No sound.' },
    stack: ['Python', 'MuJoCo', 'Kalman filter', 'A* planning', 'ArUco'],
    credits: [{ what: 'three.js, draws the 3D replay', who: 'three.js authors', licence: 'MIT', url: 'https://threejs.org' }],
    repo: 'https://github.com/harshjaveri/GPS-Denied-NAV-drone',
  },
  {
    slug: 'two-drones',
    title: 'Two drones, one map',
    category: 'Drone simulation',
    summary: 'Two drones split a building between them, share their maps by radio, find five boxes and fly home.',
    image: 'twodrones',
    alt: 'Building plan in 3D, half lit in green and half in white where each of two drones has searched',
    imageNote: 'A recorded simulator flight, replayed on this page.',
    size: 'medium', simOnly: true, sim: { kind: 'search', first: 'two' },
    overview: [
      'No GPS and no compass. Each drone works out where it is from its cameras and a small laser scanner, draws its own map and shares it by radio.',
      'Two maps drawn by two drones do not line up by themselves. Each drone slides and turns its partner’s walls until they fit its own.',
    ],
    steps: [
      { title: 'Locate', text: 'A Kalman filter joins the motion sensors, optical flow, depth pictures and laser scan. Matching walls already seen stops the drift.' },
      { title: 'Merge', text: 'Each drone fits the partner’s walls onto its own, so both work from one map.' },
      { title: 'Split', text: 'Each drone picks the next unseen place by travel cost and leaves the rest to the partner.' },
      { title: 'Stay honest', text: 'The navigation code never sees the true position. A test fails if it ever imports the simulator.' },
    ],
    results: {
      columns: ['Test, in buildings the code had never seen', 'Passed', 'Crashes'],
      rows: [['Plain floor with nothing to see motion by, two drones', '60 of 60', '0'], ['Normal floor, one or two drones', '48 of 48', '0'], ['Made harder on purpose: dead radio, lost messages, crooked pads, noisy camera', '59 of 60', '0'],
        ['Plain floor with a weak or dying scanner', '22 of 24', '0'], ['Plain floor with no scanner at all', '20 of 24', '2']],
      notes: ['A flight passes only if all five boxes are found, 95% of the floor is seen and every drone lands on its own pad.', 'Two drones see 95% of the floor in 91 seconds, one drone needs 174 (middle values of 24 buildings).'],
    },
    limits: ['Simulation only. Nothing here has flown on real hardware.', 'The sensors are models. Glass, mirrors, sunlight and motion blur are not simulated.', 'Doors are 1.5 m wide. A normal 0.9 m door is too tight for a drone this size.',
      'The wind one drone pushes down on the other is not simulated.', 'No motor is chosen yet, so the thrust is an assumption.'],
    video: { file: 'two-drones', note: 'Recorded simulator flights. No sound.' },
    stack: ['Python', 'MuJoCo', 'Kalman filter', 'Laser scanning', 'Map merging'],
    credits: [{ what: 'three.js, draws the 3D replay', who: 'three.js authors', licence: 'MIT', url: 'https://threejs.org' }],
    repo: 'https://github.com/harshjaveri/2-Drones-communication',
  },
  {
    slug: 'quadcopter',
    size: 'medium',
    title: 'Quadcopter',
    category: 'Mechanical CAD',
    year: '2026',
    summary: 'A complete airframe in SolidWorks, right down to the screws.',
    image: 'quad',
    alt: 'Quadcopter with trussed arms and a green battery hovering above a landing ring',
    imageNote: 'Rendered from the geometry in the SolidWorks assembly.',
    overview: [
      'Every piece of this drone exists in CAD: plates, trussed arms, motors, propellers, speed controllers, flight board, battery, and each screw that holds them together.',
      'One arm is modelled and used four times. Change it once and all four update.',
    ],
    steps: [
      { title: 'Frame', text: 'Two octagonal plates clamp four trussed arms between them.' },
      { title: 'Drive', text: 'A motor, prop adapter and propeller sit at the end of each arm, with a speed controller close to the root.' },
      { title: 'Stack', text: 'The flight board rides on standoffs between the plates and the battery sits on top.' },
      { title: 'Fasten', text: 'Machine screws and nuts are modelled too, so clearances can be checked before anything is cut.' },
    ],
    facts: [
      { value: '71', label: 'part instances in the render' },
      { value: '240 mm', label: 'motor to motor, diagonal' },
      { value: '4', label: 'identical trussed arms' },
    ],
    stack: ['SolidWorks', 'Assembly design', 'Part modelling'],
    repo: 'https://github.com/harshjaveri/quadcopter',
    demo: 'explode',
  },
  {
    slug: 'ros2-navigation',
    title: 'Mobile robot navigation',
    category: 'Robotics simulation',
    summary: 'Give it a goal. It reads the room, plans a route and drives there, all in simulation.',
    image: 'nav',
    alt: 'Small round robot in a walled test arena, green LiDAR points on the walls and a green path leading to a target',
    imageNote: illustration,
    overview: [
      'Point at a spot on the map and the robot works out how to reach it. No route is scripted.',
      'The robot is described in URDF, lives in a Gazebo world and runs the ROS 2 Humble navigation stack. LiDAR shows it the obstacles, Nav2 finds a path that clears them, and a controller turns that path into wheel speeds.',
    ],
    steps: [
      { title: 'Describe', text: 'Links, joints and the LiDAR mount are defined in URDF, so simulation and planning share one model of the robot.' },
      { title: 'Simulate', text: 'Gazebo supplies the physics, the world and the laser scans.' },
      { title: 'Plan', text: 'Nav2 turns scans into a costmap and finds a route that keeps clear of it.' },
      { title: 'Drive', text: 'A controller follows the route and corrects as new scans arrive.' },
    ],
    stack: ['ROS 2 Humble', 'Nav2', 'Gazebo', 'URDF', 'LiDAR'],
    demo: 'nav',
  },
  {
    slug: 'quality-inspection',
    title: 'AI quality inspection',
    category: 'Machine vision',
    year: '2026',
    summary: 'A camera checks every part on the belt. A servo gate turns the bad ones away.',
    image: 'inspect',
    alt: 'Conveyor with pens passing under a camera, one pen framed in white as faulty',
    imageNote: illustration,
    overview: [
      'A part rides the belt, stops under a camera and gets a verdict: good or bad. An ESP32 then swings a gate and sends it the right way.',
      'The model judges the whole part instead of boxing each defect. Teaching it a new product means sorting photos into two folders, not drawing on them.',
      'No faulty samples yet? A second mode learns from good parts alone and highlights whatever looks different.',
    ],
    steps: [
      { title: 'Detect', text: 'An infrared sensor sees the part arrive and the ESP32 stops the belt under the camera.' },
      { title: 'Classify', text: 'OpenCV isolates the part and a ResNet18 classifier in PyTorch returns good or bad.' },
      { title: 'Sort', text: 'The verdict goes back over serial and the servo gate moves to accept or reject.' },
      { title: 'Recover', text: 'If no verdict arrives within 4 seconds, the board rejects the part as a precaution, so the belt never waits forever.' },
    ],
    testing: [
      { title: 'Without the hardware', text: 'A simulated ESP32 can stand in for the real board, so the vision software runs with nothing plugged in.' },
      { title: 'One part at a time', text: 'Separate programs check the motors, the sensors, the servo and the alarms, so a fault can be found before everything is connected.' },
    ],
    facts: [
      { value: '2', label: 'infrared sensors on the belt' },
      { value: '170°', label: 'gate angle to accept' },
      { value: '120°', label: 'gate angle to reject' },
      { value: '4 s', label: 'timeout before the fail-safe' },
    ],
    stack: ['PyTorch', 'OpenCV', 'ESP32', 'Python', 'timm', 'Servo sorting', 'IR sensors'],
    credit: 'Harsh: software, vision and integration. Arpan Topiwala: hardware, conveyor and ESP32 electronics.',
    repo: 'https://github.com/harshjaveri/AI-inspection-with-ESP32',
  },
  {
    slug: 'document-intelligence',
    title: 'Enterprise Document Intelligence System',
    category: 'Retrieval and language models',
    summary: 'Ask a stack of PDFs one question. Get an answer, and the source to prove it.',
    image: 'rag',
    alt: 'Rows of standing documents with highlighted lines linked by green threads to one answer page',
    imageNote: illustration,
    overview: [
      'The answer is in one of the PDFs. This finds it. Ask a question and the system searches every file, pulls out the passages that matter and writes its answer from those.',
      'Every answer cites its source, because an answer you cannot check is only a guess.',
    ],
    steps: [
      { title: 'Ingest', text: 'Several PDFs go in together and are split into passages.' },
      { title: 'Retrieve', text: 'A question pulls back the passages that match it, whichever file they sit in.' },
      { title: 'Answer', text: 'The model writes from those passages rather than from general knowledge.' },
      { title: 'Cite', text: 'Each claim carries a reference to the document behind it.' },
    ],
    stack: ['RAG', 'Multi-PDF search', 'Citations'],
  },
  {
    slug: 'rfid-attendance',
    title: 'RFID attendance',
    category: 'Embedded and cloud',
    year: '2026',
    summary: 'Students tap a card. The teacher gets the attendance list on Telegram.',
    image: 'rfid',
    alt: 'ID card held above an RFID reader with green rings between them, wired to a microcontroller',
    imageNote: illustration,
    overview: [
      'The teacher taps to open the class. Students tap in. The teacher taps again, and the present and absent lists arrive on Telegram.',
      'The board stays simple: it reads cards and beeps. The decisions happen in a script beside the Google Sheet, so adding a teacher never means reprogramming the board.',
    ],
    steps: [
      { title: 'Tap', text: 'An MFRC522 reader picks up the card ID and the ESP32 sends it over verified TLS.' },
      { title: 'Match', text: 'Google Apps Script looks the ID up among teachers and students.' },
      { title: 'Record', text: 'Valid taps land in Google Sheets. Repeat taps in the same session are ignored.' },
      { title: 'Report', text: 'Closing the session, or 60 minutes passing, sends the summary to the teacher.' },
    ],
    facts: [
      { value: '60 min', label: 'before a session closes itself' },
      { value: '/currentpresent', label: 'Telegram command for the live list' },
    ],
    stack: ['ESP32', 'C++', 'MFRC522', 'Google Sheets', 'Apps Script', 'Telegram', 'Cloudflare Workers'],
    repo: 'https://github.com/harshjaveri/Attendance-Pro-',
  },
  {
    slug: 'mask-detector',
    title: 'Face mask detector',
    category: 'Machine vision',
    year: '2026',
    summary: 'Finds every face in a photo or webcam feed and checks it for a mask.',
    image: 'mask',
    alt: 'Three mannequin heads framed by detection corners, two wearing masks',
    imageNote: illustration,
    overview: [
      'Two models in a row. A pre-trained OpenCV face detector finds the faces, then a MobileNetV2 classifier, trained by transfer learning, decides whether each one wears a mask.',
      'Copies of the same photo in both training and test sets make a model look better than it is. Here, copies are grouped first, so the score stays honest.',
    ],
    steps: [
      { title: 'Find', text: 'An SSD face detector returns every face in the frame.' },
      { title: 'Classify', text: 'Each crop goes through MobileNetV2 with a small trained head.' },
      { title: 'Show', text: 'The label is drawn on the image, or live on the webcam feed.' },
    ],
    stack: ['Keras', 'MobileNetV2', 'OpenCV', 'Python'],
    repo: 'https://github.com/harshjaveri/mask-detector',
    minor: true,
  },
  {
    slug: 'upendra-publicity',
    title: 'Upendra Publicity',
    category: 'Website',
    year: '2026',
    summary: 'A website for an outdoor advertising agency in Maharashtra.',
    image: 'hoarding',
    alt: 'Lit roadside billboard at night with light trails passing beneath it',
    imageNote: illustration,
    overview: [
      'A marketing site for an outdoor advertising agency, built in Next.js with pages for services, media, company history and contact.',
      'The contact form validates on both client and server, limits repeat submissions, and stores enquiries as well as emailing them.',
    ],
    steps: [
      { title: 'Structure', text: 'All site copy sits in one typed data file, so pages never disagree.' },
      { title: 'Motion', text: 'Video hero, smooth scrolling and staged reveals.' },
      { title: 'Contact', text: 'Form, database record and email, with a WhatsApp shortcut beside them.' },
    ],
    stack: ['Next.js', 'TypeScript', 'Tailwind CSS', 'Prisma'],
    credit: 'Team project.',
    repo: 'https://github.com/harshjaveri/up',
    minor: true,
  },
]

/** Each skill lists the projects that use it, so the page can show evidence.
    Keep this short: the full stack is on each project page. */
export const skills: { group: string; items: { name: string; in: string[] }[] }[] = [
  { group: 'Robotics', items: [
    { name: 'ROS 2 Humble', in: ['smart-robot', 'ros2-navigation'] }, { name: 'Nav2', in: ['smart-robot', 'ros2-navigation'] }, { name: 'Gazebo', in: ['smart-robot', 'ros2-navigation'] }, { name: 'MuJoCo', in: ['delivery-drone', 'two-drones'] } ] },
  { group: 'Vision and AI', items: [
    { name: 'OpenCV', in: ['quality-inspection', 'mask-detector'] }, { name: 'PyTorch', in: ['quality-inspection'] }, { name: 'Keras', in: ['mask-detector'] }, { name: 'RAG', in: ['document-intelligence'] } ] },
  { group: 'Embedded', items: [
    { name: 'ESP32', in: ['quality-inspection', 'rfid-attendance'] }, { name: 'Arduino C++', in: ['quality-inspection', 'rfid-attendance'] }, { name: 'RFID', in: ['rfid-attendance'] } ] },
  { group: 'Design and code', items: [
    { name: 'SolidWorks', in: ['quadcopter'] }, { name: 'Python', in: ['smart-robot', 'delivery-drone', 'two-drones', 'quality-inspection', 'mask-detector'] }, { name: 'Google Apps Script', in: ['rfid-attendance'] } ] },
]

/** Add internships, clubs or jobs here. Newest first. */
export const experience: { period: string; role: string; place: string }[] = [
  { period: 'Now', role: 'Robotics and AI, final year', place: 'MGM JNEC' },
]
