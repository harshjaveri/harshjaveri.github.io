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
  /** Text row under the main grid instead of a card. */
  minor?: boolean
}

const illustration = 'Rendered illustration of the idea, not a photo of the build.'

export const projects: Project[] = [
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
    slug: 'quadcopter',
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
    { name: 'ROS 2 Humble', in: ['ros2-navigation'] }, { name: 'Nav2', in: ['ros2-navigation'] }, { name: 'Gazebo', in: ['ros2-navigation'] } ] },
  { group: 'Vision and AI', items: [
    { name: 'OpenCV', in: ['quality-inspection', 'mask-detector'] }, { name: 'PyTorch', in: ['quality-inspection'] }, { name: 'Keras', in: ['mask-detector'] }, { name: 'RAG', in: ['document-intelligence'] } ] },
  { group: 'Embedded', items: [
    { name: 'ESP32', in: ['quality-inspection', 'rfid-attendance'] }, { name: 'Arduino C++', in: ['quality-inspection', 'rfid-attendance'] }, { name: 'RFID', in: ['rfid-attendance'] } ] },
  { group: 'Design and code', items: [
    { name: 'SolidWorks', in: ['quadcopter'] }, { name: 'Python', in: ['quality-inspection', 'mask-detector'] }, { name: 'Google Apps Script', in: ['rfid-attendance'] } ] },
]

/** Add internships, clubs or jobs here. Newest first. */
export const experience: { period: string; role: string; place: string }[] = [
  { period: 'Now', role: 'Robotics and AI, final year', place: 'MGM JNEC' },
]
