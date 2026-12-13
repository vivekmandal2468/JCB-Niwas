/**
 * Indian & DTU Student Name Segmenter
 * -----------------------------------
 * Splits concatenated lowercase DTU email local-part names such as
 * "vivekkumarmandal" -> ["vivek", "kumar", "mandal"] -> "Vivek Kumar Mandal"
 * while keeping single names like "dheeraj", "piyush", "kishlay", "shivansh",
 * "harshita", and "sandeep" intact without false splits.
 */

// Single-word given names (including compound single-word names like sandeep,
// shivansh, harshita, vivekanand, chandrashekhar so they are never over-split).
const FIRST_NAMES = new Set([
  "aaditya", "aakash", "aakanksha", "aanchal", "aamira", "aamir", "aarav",
  "aarti", "aarush", "aashish", "aayush", "aayushi", "abdul", "abhay",
  "abhijeet", "abhijit", "abhilash", "abhimanyu", "abhinav", "abhishek",
  "abhishekh", "achyut", "adarsh", "aditi", "aditya", "advait", "aftab",
  "agastya", "aishwarya", "ajay", "ajeet", "ajit", "akanksha", "akash",
  "akhil", "akhilesh", "akriti", "akshara", "akshat", "akshay", "alok",
  "alisha", "amaan", "aman", "amandeep", "amar", "amarnath", "ambuj", "ameen",
  "ameya", "amir", "amit", "amitabh", "amresh", "amrit", "amrita", "amritansh",
  "amulya", "anand", "anant", "ananya", "anchal", "angad", "aniket", "anil",
  "animesh", "anirudh", "aniruddh", "aniruddha", "anish", "anisha", "anita",
  "anjali", "anjani", "ankit", "ankita", "ankur", "ankush", "anmol", "annu",
  "anoop", "ansh", "anshi", "anshika", "anshu", "anshul", "anshuman", "antariksh",
  "anu", "anubhav", "anugrah", "anuj", "anuja", "anup", "anupam", "anurag",
  "anusha", "anushka", "anvesh", "anwesha", "aparajita", "apoorv", "apoorva",
  "apurv", "apurva", "aradhya", "aravind", "arbaaz", "archana", "archit",
  "arhan", "arihant", "arjun", "arman", "armaan", "arnav", "arpit", "arpita",
  "arsh", "arshad", "arti", "arun", "arvind", "aryan", "aseem", "asha",
  "ashish", "ashna", "ashok", "ashutosh", "ashwani", "ashwin", "ashwini",
  "asim", "asmit", "asmita", "astitva", "atharv", "atharva", "atul", "avani",
  "avanish", "avi", "avinash", "aviral", "avish", "ayush", "ayushi", "ayushman",
  "azad", "azam", "babita", "babul", "badal", "balaji", "baldev", "balram",
  "balwant", "bandana", "bankim", "barkha", "basant", "bhagat", "bhagirath",
  "bhagyashree", "bhanu", "bharat", "bhargav", "bhargavi", "bharti", "bhaskar",
  "bhavesh", "bhavik", "bhavika", "bhavishya", "bhavna", "bhavuk", "bhavya",
  "bhawna", "bheem", "bhim", "bhoomika", "bhupendra", "bhupesh", "bhushan",
  "bhuvnesh", "bibek", "brij", "brijesh", "brijmohan", "chaitanya", "chaman",
  "chandan", "chandni", "chandra", "chandrakant", "chandrashekhar", "charu",
  "charul", "chetan", "chetna", "chhavi", "chintan", "chirag", "chiranjeev",
  "daksh", "damini", "danish", "darpan", "darshan", "dayanand", "debasis",
  "debashish", "deeksha", "deep", "deepak", "deepankar", "deepansh",
  "deepanshu", "deepesh", "deepika", "deepti", "dev", "devansh", "devanshi",
  "devashish", "devdatta", "devendra", "devesh", "devika", "devraj", "devrat",
  "dhairya", "dhananjay", "dhanraj", "dharam", "dharmendra", "dhawal",
  "dheeraj", "dhiraj", "dhruv", "dhruva", "digvijay", "diksha", "dileep",
  "dilip", "dinesh", "dipanshu", "dipesh", "disha", "dishant", "divya",
  "divyansh", "divyanshi", "divyanshu", "drishti", "dushyant", "ehsan",
  "ekansh", "ekta", "esha", "eshan", "faiz", "faizan", "farhan", "faisal",
  "farid", "firoz", "gagan", "gagandeep", "gajendra", "ganesh", "garima",
  "garv", "garvit", "gaurav", "gauri", "gaurika", "gautam", "gautham",
  "gayatri", "geeta", "geetanjali", "girish", "gokul", "gopal", "gopika",
  "gourav", "govind", "govinda", "gulshan", "gunjan", "gurdeep", "gurmeet",
  "gurpreet", "gursimran", "gyanendra", "haider", "hamza", "hanuman",
  "hardeep", "hardik", "harendra", "hari", "harikesh", "harish", "harmeet",
  "harpreet", "harsh", "harsha", "harshad", "harshal", "harshil", "harshit",
  "harshita", "harshul", "harshvardhan", "hasan", "heena", "hemant", "hemraj",
  "hetal", "himadri", "himani", "himanshu", "himanshi", "hina", "hitesh",
  "hritik", "hrithik", "hrishikesh", "ibrahim", "idris", "ihsan", "ikshit",
  "imran", "inderjeet", "indrajit", "indrani", "irfan", "isha", "ishaan",
  "ishan", "ishani", "ishika", "ishita", "ishwar", "jagdeep", "jagdish",
  "jagrati", "jagriti", "jahnvi", "jai", "jaideep", "jaidev", "jaikishan",
  "jaiswal", "janak", "janki", "janvi", "jasmeet", "jaspreet", "jaswant",
  "jatin", "javed", "jay", "jayant", "jayanth", "jaydeep", "jayesh", "jayendra",
  "jayvardhan", "jeevan", "jhanvi", "jigyasa", "jitender", "jitendra",
  "jitesh", "jyoti", "jyotirmay", "jyotsna", "kabeer", "kabir", "kailash",
  "kajal", "kalpana", "kalpesh", "kalyani", "kamal", "kamakshi", "kamlesh",
  "kamna", "kamran", "kamya", "kanak", "kanchan", "kanhaiya", "kanika",
  "kanishk", "kanishka", "kapil", "karamveer", "karan", "karishma", "kartik",
  "karthik", "kartikeya", "kashish", "kaushal", "kaushik", "kavita", "kavya",
  "kavyansh", "keshav", "khushi", "khushboo", "kiaan", "kiran", "kirti",
  "kishan", "kishlay", "kishore", "komal", "konark", "krishna", "krishnakant",
  "krishnamurthy", "kriti", "kritika", "kshitij", "kuldeep", "kunal",
  "kundan", "kush", "kushagra", "kushal", "laksh", "lakshay", "lakshmi",
  "lakshya", "lalit", "latika", "lavanya", "laxman", "laxmi", "laxmikant",
  "leena", "lokesh", "lovepreet", "madhav", "madhavi", "madhu", "madhur",
  "madhuri", "mahak", "mahalakshmi", "mahaveer", "mahendra", "mahesh",
  "maheshwar", "mahima", "maitreyi", "malavika", "malini", "mallika",
  "mamta", "manan", "manas", "manav", "mandeep", "mandar", "maneesh",
  "mangal", "manish", "manisha", "manjeet", "manjul", "manmeet", "mannat",
  "manoj", "manpreet", "mansi", "manu", "manvendra", "manvi", "mayank",
  "mayur", "mayuri", "md", "meena", "meenakshi", "meera", "megha", "meghna",
  "mehak", "mehul", "mihir", "milind", "mishika", "mitali", "mitesh",
  "mithilesh", "mithun", "mohammad", "mohammed", "mohan", "mohini", "mohit",
  "moksh", "monika", "mridul", "mridula", "mudit", "muhammad", "mukesh",
  "mukul", "mukund", "muskaan", "muskan", "nadeem", "nagesh", "naina",
  "nakul", "nalini", "naman", "namita", "namrata", "nanda", "nandani",
  "nandini", "naresh", "narayan", "narendra", "naveen", "navneet", "navya",
  "nawab", "nayan", "nayantara", "nazia", "neelam", "neelesh", "neeraj",
  "neha", "nidhi", "nihar", "niharika", "niket", "nikhil", "nikita",
  "nikunj", "nilay", "nilesh", "nimish", "nimisha", "niraj", "niranjan",
  "nirav", "nirmal", "nirmala", "nirbhay", "nisha", "nishant", "nishika",
  "nishit", "nishita", "nitesh", "niti", "nitika", "nitin", "nitish",
  "nitya", "nivedita", "nupur", "ojas", "ojasvi", "om", "omkar", "padmini",
  "palak", "palash", "pallav", "pallavi", "pankaj", "parakh", "param",
  "paras", "parth", "paridhi", "parul", "parv", "parveen", "pavan", "pawan",
  "payal", "piyush", "pooja", "poonam", "poornima", "prabal", "prabhakar",
  "prabhat", "prabhjot", "prachi", "pradeep", "pradip", "pradyumn", "pragati",
  "pragya", "prahlad", "prakash", "prakhar", "prakriti", "pramod", "pranav", "pranjal",
  "pranjali", "pranay", "prashant", "prateek", "pratham", "prathamesh",
  "pratik", "pratiksha", "pratyaksh", "pratyush", "praveen", "pravin",
  "preeti", "prem", "prerna", "prince", "prisha", "prithvi", "prithviraj",
  "priya", "priyank", "priyanka", "priyansh", "priyanshi", "priyanshu",
  "puja", "pulkit", "puneet", "punit", "purab", "puran", "purnima", "purva",
  "purvi", "pushkar", "pushp", "pushpendra", "radha", "radhika", "raghav",
  "raghavendra", "ragini", "rahil", "rahman", "rahul", "raj", "rajan",
  "rajat", "rajdeep", "rajeev", "rajender", "rajendra", "rajesh",
  "rajeshwar", "rajeshwari", "rajiv", "rajlaxmi", "rajneesh", "rajnish",
  "rajveer", "rakesh", "rakhi", "rakshit", "rakshita", "ram", "raman",
  "ramandeep", "ramesh", "rameshwar", "ramit", "rana", "ranbir", "randhir",
  "ranjan", "ranjana", "ranjeet", "ranjit", "ranveer", "ranvijay", "rashi",
  "rashmi", "rashmika", "ratan", "ratnesh", "raunak", "ravi", "ravikant",
  "ravindra", "ravish", "reema", "reena", "rehan", "rekha", "renu", "renuka",
  "reshma", "reyansh", "rhea", "richa", "riddhi", "riddhima", "rishab",
  "rishabh", "rishi", "rishika", "rishit", "rishita", "ritesh", "ritik",
  "ritika", "ritu", "rituraj", "ritvik", "ritwik", "riya", "riyansh",
  "riyanshi", "rizwan", "rohan", "rohit", "rohini", "romil", "ronak",
  "ronit", "roop", "roopak", "roshni", "ruchi", "ruchika", "ruchir", "rudra",
  "rudraksh", "rudransh", "rukmini", "rupali", "rupesh", "rushil", "saakshi",
  "saarthak", "sabya", "sabyasachi", "sachin", "sadaf", "sadhna", "sagar",
  "sahaj", "sahil", "saif", "sajal", "saket", "saksham", "sakshi", "salil",
  "salman", "saloni", "samar", "samarth", "sameer", "samiksha", "samir",
  "sampada", "samriddhi", "samridhi", "sana", "sanchay", "sanchit",
  "sanchita", "sandeep", "sandhya", "sandip", "sangam", "sangeeta", "sanjay",
  "sanjana", "sanjeet", "sanjeev", "sanjiv", "sankalp", "sanket",
  "sanskriti", "santosh", "sanya", "sanyam", "sapna", "saransh", "sarika",
  "sarita", "sarthak", "sarvesh", "satish", "satvik", "satwik", "satyam",
  "satyendra", "saumya", "saurabh", "saurav", "savita", "sayantan", "seema",
  "sejal", "shaan", "shabnam", "shadab", "shagun", "shahbaz", "shahid",
  "shailendra", "shailesh", "shailja", "shakshi", "shakti", "shalini",
  "shambhavi", "shantanu", "sharad", "sharan", "shashi", "shashank",
  "shashikant", "shashwat", "shaurya", "shefali", "shehbaz", "shekhar",
  "shikha", "shikhar", "shilpa", "shilpi", "shipra", "shishir", "shiv",
  "shiva", "shivam", "shivanand", "shivang", "shivangi", "shivani",
  "shivansh", "shivendra", "shivraj", "shlok", "shobhit", "shradha",
  "shraddha", "shravan", "shreya", "shrey", "shreyans", "shreyansh",
  "shreyas", "shrikant", "shriram", "shrishti", "shristi", "shruti",
  "shubh", "shubham", "shubhangi", "shubhank", "shubhankar", "shukla",
  "shweta", "siddhant", "siddharth", "siddhartha", "siddhi", "sidhant",
  "sidharth", "simran", "simranpreet", "sindhu", "smriti", "sneha",
  "snehal", "snigdha", "sohail", "soham", "sohan", "sohit", "somya",
  "sonakshi", "sonal", "sonali", "sonam", "sonia", "sonu", "soumya",
  "sourabh", "sourav", "sparsh", "srishti", "stuti", "subh", "subham",
  "subhash", "subhi", "subodh", "suchi", "suchita", "sudesh", "sudha",
  "sudhanshu", "sudheer", "sudhir", "sugandha", "suhani", "suhas", "sujal",
  "sujata", "sujeet", "sujit", "sukanya", "sukhdeep", "sukriti", "sulabh",
  "suman", "sumedha", "sumit", "sumita", "sunaina", "sunanda", "sunidhi",
  "sunil", "sunita", "sunny", "supriya", "suraj", "surbhi", "surendra",
  "suresh", "surya", "suryakant", "suryansh", "sushant", "sushil",
  "sushma", "sushmita", "suyash", "swami", "swapnil", "swara", "swati",
  "sweta", "syed", "tabish", "taj", "tamanna", "tanay", "taneesha",
  "tanish", "tanisha", "tanishk", "tanishka", "tanishq", "tanmay", "tanu",
  "tanuj", "tanuja", "tanvi", "tanya", "tapas", "tapan", "tarak", "taran",
  "tariq", "tarun", "taruna", "tejas", "tejasvi", "tejaswi", "trilok",
  "tripti", "trisha", "tushar", "twinkle", "uday", "udit", "udita",
  "ujjwal", "ujwal", "umang", "umar", "umesh", "unnati", "upasana",
  "upendra", "urmi", "urmila", "urvashi", "usha", "usman", "utkarsh",
  "utsav", "uttam", "vaibhav", "vaibhavi", "vaidehi", "vaishali",
  "vaishnavi", "vandana", "vani", "vansh", "vanshika", "varsha", "varun",
  "vasant", "vasudha", "vasundhara", "ved", "vedant", "vedika", "veer",
  "vibha", "vibhor", "vibhuti", "vidhi", "vidit", "vidushi", "vidya",
  "vidyanand", "vihaan", "vijai", "vijay", "vikas", "vikash", "vikram",
  "vikrant", "vimal", "vinay", "vinayak", "vineet", "vineeta", "vinit",
  "vinita", "vinod", "vipin", "vipul", "viraj", "virat", "virendra",
  "vishal", "vishesh", "vishnu", "vishal", "vishwajit", "vishwas", "vivek",
  "vivekanand", "vrinda", "yash", "yashasvi", "yashika", "yashoda",
  "yashpal", "yashraj", "yashvardhan", "yashwant", "yatin", "yogendra",
  "yogesh", "yudhishthir", "yukta", "yuvraj", "zaid", "zain", "zoya",
]);

// Middle / honorific tokens commonly appearing between first name and surname.
const MIDDLE_NAMES = new Set([
  "bahadur", "bala", "bihari", "chandra", "dev", "devi", "kant", "kanta",
  "kishore", "kumar", "kumari", "lal", "mohan", "nandan", "narayan", "nath",
  "prakash", "prasad", "pratap", "ranjan", "rani", "saran", "shankar",
  "shekhar", "singh",
]);

// Distinct, multi-syllable surnames that reliably mark a word boundary even
// if the preceding given name is uncommon and not in FIRST_NAMES.
const STRONG_SURNAMES = new Set([
  "acharya", "adhikari", "agarwal", "aggarwal", "agrawal", "ahmad", "ahmed",
  "ahuja", "anand", "ansari", "arora", "asthana", "awasthi", "baghel",
  "bahuguna", "bains", "bajaj", "banerjee", "bansal", "barman", "basak",
  "batra", "behera", "bhadoria", "bhadauria", "bhalla", "bhandari",
  "bharadwaj", "bhardwaj", "bhatia", "bhatnagar", "bhatt", "bhattacharjee",
  "bhattacharya", "bhosale", "bhowmik", "bisht", "biswas", "biyani",
  "bothra", "bundela", "burman", "chadha", "chakraborty", "chandel",
  "chatterjee", "chaturvedi", "chaudhary", "chaudhry", "chauhan", "chawla",
  "chettri", "chhabra", "chhetri", "chopra", "choudhary", "choudhury",
  "chowdhury", "dahiya", "dasgupta", "datta", "desai", "deshmukh",
  "deshpande", "deshwal", "dhawan", "dhillon", "dhiman", "dhingra",
  "dimri", "dobhal", "dubey", "duggal", "dutta", "dwivedi", "gahlot",
  "gandhi", "ganguly", "gautam", "ghosh", "goyal", "grewal", "grover",
  "gujjar", "gulati", "gupta", "gurjar", "gurung", "halder", "hazra",
  "hegde", "hooda", "husain", "hussain", "iyengar", "jadav", "jadeja",
  "jadhav", "jaiswal", "jangra", "jindal", "johar", "johri", "joshi",
  "juneja", "kadam", "kakkar", "kalra", "kamath", "kandpal", "kansal",
  "kapoor", "kapur", "karki", "karmakar", "kashyap", "kataria", "katyal",
  "kaushik", "khandelwal", "khanduri", "khanna", "khatri", "khosla",
  "khurana", "kochhar", "kochar", "kohli", "kothari", "krishnan",
  "kulkarni", "kulshrestha", "kumar", "kumari", "kunwar", "kushwaha",
  "laddha", "luthra", "madaan", "madan", "mahajan", "mahato", "maheshwari",
  "mahto", "majumdar", "makkar", "malhotra", "malik", "mandal", "marwah",
  "mathur", "maurya", "mazumdar", "meena", "mehra", "mehta", "menon",
  "mirza", "mishra", "misra", "mittal", "mohanty", "mohapatra", "mondal",
  "monga", "mukherjee", "murthy", "nagar", "nagpal", "naidu", "naqvi",
  "narang", "nautiyal", "nayak", "nigam", "nishad", "oberai", "oberoi",
  "oswal", "panda", "pande", "pandey", "panigrahi", "panwar", "parashar",
  "parekh", "parida", "parihar", "parikh", "parmar", "passi", "paswan",
  "patel", "pathak", "pathan", "patidar", "patil", "patnaik", "pattnaik",
  "pawar", "pillai", "pokhriyal", "porwal", "pradhan", "prajapati",
  "prasad", "purohit", "qureshi", "raghuvanshi", "rajbhar", "rajput",
  "rathod", "rathore", "raturi", "rawat", "reddy", "rizvi", "rout",
  "sabharwal", "sachdeva", "sahgal", "sahoo", "saini", "saluja", "samal",
  "sangwan", "sarkar", "sarna", "sawant", "saxena", "sehgal", "sekhon",
  "semwal", "sengar", "sengupta", "sethi", "shandilya", "sharma", "shaikh",
  "sheikh", "shetty", "shinde", "shrestha", "shrivastava", "shroff",
  "shukla", "siddiqui", "sidhu", "singh", "singhal", "singhania",
  "sinha", "sisodia", "solanki", "somani", "srivastava", "subramanian",
  "suryavanshi", "swamy", "talukdar", "talwar", "tamang", "taneja",
  "tanwar", "tewari", "thakur", "thapa", "thapar", "tiwari", "tomar",
  "trehan", "tripathi", "tripathy", "trivedi", "tyagi", "uniyal",
  "upadhyay", "upreti", "vashisht", "vashisth", "venkatesh", "verma",
  "vishwakarma", "wadhwa", "yadav", "zaidi",
]);

// Short or suffix-overlapping surnames (e.g., "raj", "pal", "das", "roy",
// "sen", "ali") that should only split when neighboring chunks are also known.
const SHORT_OR_AMBIGUOUS_SURNAMES = new Set([
  "ali", "arya", "bedi", "beg", "bhat", "bind", "bose", "brar", "daga",
  "das", "dash", "dhar", "garg", "gill", "gohel", "jain", "jat", "jha",
  "kaur", "khan", "koul", "lama", "mann", "modi", "more", "nair", "nanda",
  "nandi", "negi", "pai", "pal", "pant", "paul", "puri", "rai", "raj",
  "rana", "rao", "roy", "saha", "sahu", "sen", "shah", "soni", "sood",
  "subba", "suri", "syed", "sayyed", "vig",
]);

// Trailing fragments that belong to single Indian given names rather than
// unseen surnames (prevents splitting "harshita" -> "harsh ita", etc.).
const SINGLE_NAME_SUFFIX_GUARDS = [
  "ita", "ika", "ini", "ani", "angi", "anshi", "anshu", "endra", "eshwar",
  "vardhan", "preet", "deep",
];

function isPronounceableUnknown(sub) {
  if (sub.length < 3) return false;
  if (!/[aeiouy]/.test(sub)) return false;
  // Reject 4+ consecutive consonants (rare outside known clusters)
  if (/[^aeiouy]{5,}/.test(sub)) return false;
  return true;
}

function getKnownRole(word) {
  const isFirst = FIRST_NAMES.has(word);
  const isMiddle = MIDDLE_NAMES.has(word);
  const isStrongSurname = STRONG_SURNAMES.has(word);
  const isShortSurname = SHORT_OR_AMBIGUOUS_SURNAMES.has(word);
  const isKnown = isFirst || isMiddle || isStrongSurname || isShortSurname;
  return { isFirst, isMiddle, isStrongSurname, isShortSurname, isKnown };
}

function scoreKnownChunk(word, start, end, totalLen) {
  const { isFirst, isMiddle, isStrongSurname, isShortSurname } =
    getKnownRole(word);

  let score = word.length * 2.4;

  // Prefer keeping an entire matching name unsplit (e.g., "dheeraj", "sandeep")
  if (start === 0 && end === totalLen) {
    score += isFirst ? 12 : 8;
  }

  if (start === 0) {
    score += isFirst ? 8 : isStrongSurname || isMiddle ? 5 : 2;
  } else if (end === totalLen) {
    score += isStrongSurname ? 8 : isMiddle ? 7 : isShortSurname ? 6 : 4;
  } else {
    score += isMiddle ? 5 : isFirst ? 4 : isStrongSurname ? 4 : 2;
  }

  // Reward longer cohesive dictionary words over splitting them into sub-words
  score += Math.min(word.length, 12) * 0.5;
  return score;
}

/**
 * Segments a single lowercase alphabetic token into Indian/DTU name words.
 * Uses dynamic programming over weighted first, middle, and surname lexicons.
 */
export function segmentConcatenatedWord(raw) {
  const word = String(raw ?? "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");

  const n = word.length;
  if (!n) return [];
  if (n <= 4) return [word];

  // Fast path: whole token is already a known first name (e.g., dheeraj, piyush)
  if (FIRST_NAMES.has(word)) {
    return [word];
  }

  // dp[i] holds best segmentation of word[0..i)
  const dp = Array.from({ length: n + 1 }, () => null);
  dp[0] = {
    score: 0,
    words: [],
    roles: [],
    hasStrongAnchor: false,
    unknownCount: 0,
  };

  for (let i = 0; i < n; i++) {
    const prev = dp[i];
    if (!prev) continue;

    for (let j = i + 2; j <= n; j++) {
      const sub = word.slice(i, j);
      const role = getKnownRole(sub);
      const isWhole = i === 0 && j === n;

      // Guard 1: Short ambiguous 2-char names (e.g., "om", "md") only allowed at start
      if (sub.length === 2 && !role.isKnown) continue;
      if (sub.length === 2 && i > 0) continue;

      let chunkScore = -Infinity;
      let nextUnknownCount = prev.unknownCount;
      let nextStrongAnchor = prev.hasStrongAnchor || role.isStrongSurname || role.isMiddle;

      if (role.isKnown) {
        chunkScore = scoreKnownChunk(sub, i, j, n);
        // Short surnames at the end only add anchor strength if preceded by a known name
        if (role.isShortSurname && !role.isStrongSurname && prev.unknownCount === 0 && i > 0) {
          nextStrongAnchor = true;
        }
      } else if (isWhole) {
        // Whole unknown name baseline (keeps e.g. "kishlay" unsplit)
        chunkScore = 2.5;
        nextUnknownCount += 1;
      } else if (isPronounceableUnknown(sub)) {
        // Allow at most 1 unknown chunk in a segmented full name:
        // - unknown prefix + known surname (e.g., uncommon first name + sharma)
        // - high-confidence >=5-char first name + unknown surname (len >= 4)
        if (prev.unknownCount >= 1) continue;

        if (i === 0) {
          // Unknown prefix: score negatively so only strong surnames justify splitting
          chunkScore = -3.2 - sub.length * 0.15;
          nextUnknownCount += 1;
        } else if (j === n) {
          // Unknown tail: only split if preceded by a >=5-char known first name
          // and tail doesn't resemble a single-name feminine/compound suffix.
          const prevWord = prev.words[prev.words.length - 1] || "";
          const prevKnown = FIRST_NAMES.has(prevWord) && prevWord.length >= 5;
          const looksLikeSuffix = SINGLE_NAME_SUFFIX_GUARDS.some((sfx) =>
            sub.endsWith(sfx)
          );
          if (!prevKnown || sub.length < 4 || looksLikeSuffix) continue;
          chunkScore = -1.5;
          nextUnknownCount += 1;
          nextStrongAnchor = true;
        } else {
          // Never allow an unknown chunk stuck in the middle
          continue;
        }
      } else {
        continue;
      }

      const boundaryPenalty = i === 0 ? 0 : 9.0;
      const candidateScore = prev.score + chunkScore - boundaryPenalty;

      // Require any split that contains an unknown chunk to have a strong anchor
      if (j === n && prev.words.length + 1 > 1 && nextUnknownCount > 0 && !nextStrongAnchor) {
        continue;
      }

      const existing = dp[j];
      if (!existing || candidateScore > existing.score) {
        dp[j] = {
          score: candidateScore,
          words: [...prev.words, sub],
          roles: [...prev.roles, role],
          hasStrongAnchor: nextStrongAnchor,
          unknownCount: nextUnknownCount,
        };
      }
    }
  }

  const best = dp[n];
  if (!best || best.words.length === 0) {
    return [word];
  }

  // Final safety check: if multi-word split uses a short/ambiguous surname after
  // an unknown prefix, fall back to the single unbroken word.
  if (best.words.length > 1 && best.unknownCount > 0) {
    const lastRole = best.roles[best.roles.length - 1];
    const lastWord = best.words[best.words.length - 1];
    if (
      lastRole?.isShortSurname &&
      !lastRole?.isStrongSurname &&
      best.roles[0]?.isKnown === false
    ) {
      return [word];
    }
    if (!lastRole?.isKnown && lastWord.length < 4) {
      return [word];
    }
  }

  return best.words;
}
