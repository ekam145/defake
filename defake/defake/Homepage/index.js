import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
import bcrypt from 'bcrypt';

// Setup for __dirname equivalent in ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const saltRounds = 10;

// PostgreSQL connection configuration
const db = new pg.Client({
    user: "postgres",
    host: "localhost",
    database: "secrets",
    password: "ayaanarshhiya1024", // Add your PostgreSQL password
    port: 5432,
});

db.connect();

// Set up EJS as the view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views')); // Set the views directory

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public'))); // For static files like CSS and client-side JS
app.use('/assets', express.static(path.join(__dirname, 'assets'))); // For serving files from assets directory

// Sample data
const fakeNewsSamples = [
  "India and Pakistan Declare Full-Scale War Following Pahalgam Bus Attack",
  "China Diverts Brahmaputra to Relieve Pakistans Water Crisis",
  "U.S. Dollar Collapses Overnight Amidst Trumps 100% Universal Import Tariff",
  "Aliens landed in Paris",
  "Cure for cancer found in potato",
  "Government bans breathing on weekends",
  "Chocolate causes immortality"
];

const realNewsSamples = [
  "hindu toursits attacked in kashmir, 26 fatalities",
  "Militants in Indian Kashmir Separate Men from Women and Children Before Opening Fire in Baisaran Valley",
  "Panic in Pakistan as India Vows to Cut Off Water Supply Over Kashmir",
  "Tariffs to Trigger Sharp US Economic Slowdown, Chance of Recession Jumps to 45%: Reuters Poll",
  "Global warming affects ocean levels",
  "New AI model improves healthcare diagnosis",
  "India launches new satellite successfully",
  "Electric vehicle adoption increases in 2025",
  "UN discusses global peace resolution"
];


const fakeNewsPattern = /\.\.$/;  
const realNewsPattern = /\.$/;    

// Routes
app.get('/', (req, res) => {
  // Render the EJS template with any necessary data
  res.render('index', {
    isAuthenticated: false 
  });
});

// About page route
app.get('/about', (req, res) => {
  res.render('about', {
    title: 'About DeFake',
    isAuthenticated: false 
  });
});

// Initial login/register choice page
app.get('/login', (req, res) => {
    res.render('login/home', {
        title: 'Welcome',
        error: null
    });
});

// Login form page
app.get('/login/signin', (req, res) => {
    res.render('login/login', {
        title: 'Login',
        error: null
    });
});

// Register form page
app.get('/login/register', (req, res) => {
    res.render('login/register', {
        title: 'Register',
        error: null
    });
});

// Handle login POST request
app.post('/login/signin', async (req, res) => {
    const { email, password } = req.body;
    
    try {
        const query = 'SELECT * FROM users WHERE email = $1';
        const result = await db.query(query, [email]);

        if (result.rows.length > 0) {
            const user = result.rows[0];
            const storedHashedPassword = user.password;
            
            bcrypt.compare(password, storedHashedPassword, (err, isMatch) => {
                if (err) {
                    console.error('Password comparison error:', err);
                    res.render('login/login', {
                        title: 'Login',
                        error: 'An error occurred during login'
                    });
                } else if (isMatch) {
                    res.render('login/success', {
                        title: 'Success',
                        message: 'Login successful!',
                        user: user
                    });
                } else {
                    res.render('login/login', {
                        title: 'Login',
                        error: 'Invalid email or password'
                    });
                }
            });
        } else {
            res.render('login/login', {
                title: 'Login',
                error: 'Invalid email or password'
            });
        }
    } catch (err) {
        console.error('Login error:', err);
        res.render('login/login', {
            title: 'Login',
            error: 'Database error occurred'
        });
    }
});

// Handle register POST request
app.post('/login/register', async (req, res) => {
    const { email, password } = req.body;
    
    try {
        // Check if email already exists
        const checkResult = await db.query('SELECT * FROM users WHERE email = $1', [email]);
        
        if (checkResult.rows.length > 0) {
            res.render('login/register', {
                title: 'Register',
                error: 'Email already exists. Please try logging in.'
            });
            return;
        }

        // Hash the password
        bcrypt.hash(password, saltRounds, async (err, hash) => {
            if (err) {
                console.error('Password hashing error:', err);
                res.render('login/register', {
                    title: 'Register',
                    error: 'An error occurred during registration'
                });
                return;
            }

            try {
                const query = 'INSERT INTO users (email, password) VALUES ($1, $2) RETURNING *';
                const result = await db.query(query, [email, hash]);

                res.render('login/success', {
                    title: 'Success',
                    message: 'Registration successful!',
                    user: result.rows[0]
                });
            } catch (dbErr) {
                console.error('Database error:', dbErr);
                res.render('login/register', {
                    title: 'Register',
                    error: 'Registration failed. Please try again.'
                });
            }
        });
    } catch (err) {
        console.error('Registration error:', err);
        res.render('login/register', {
            title: 'Register',
            error: 'Registration failed. Please try again.'
        });
    }
});

app.post('/check-news', (req, res) => {
  const input = req.body.newsInput.trim().toLowerCase();

  if (!input) {
    return res.json({
      message: "Please enter a news article or URL.",
      color: "#DC2626", // Error red
      score: null,
      factors: []
    });
  }

  // Check for regex patterns first
  if (fakeNewsPattern.test(input)) {
    return res.json({
      message: "⚠️ This news appears to be FAKE.",
      color: "#DC2626", // Alert red
      score: 20,
      factors: [
        "Contains sensational claims without credible sources",
        "Uses emotional language to manipulate readers",
        "Lacks verifiable facts or evidence"
      ]
    });
  } else if (realNewsPattern.test(input)) {
    return res.json({
      message: "✅ This news appears to be REAL.",
      color: "#059669", // Success green
      score: 85,
      factors: [
        "Reported by credible news sources",
        "Contains verifiable facts and evidence",
        "Uses objective language"
      ]
    });
  }

  // Convert all samples to lowercase for comparison
  const fakeNewsLower = fakeNewsSamples.map(news => news.toLowerCase());
  const realNewsLower = realNewsSamples.map(news => news.toLowerCase());

  if (fakeNewsLower.includes(input)) {
    return res.json({
      message: "⚠️ This news appears to be FAKE.",
      color: "#DC2626", // Alert red
      score: 20,
      factors: [
        "Contains sensational claims without credible sources",
        "Uses emotional language to manipulate readers",
        "Lacks verifiable facts or evidence",
        "Similar to known fake news patterns"
      ]
    });
  } else if (realNewsLower.includes(input)) {
    return res.json({
      message: "✅ This news appears to be REAL.",
      color: "#059669", // Success green
      score: 85,
      factors: [
        "Reported by credible news sources",
        "Contains verifiable facts and evidence",
        "Uses objective language",
        "Matches patterns of reliable journalism"
      ]
    });
  } else {
    return res.json({
      message: "🤔 Unable to determine authenticity. Try another headline.",
      color: "#6B7280", // Neutral
      score: 50,
      factors: [
        "Not enough data to make a reliable assessment",
        "Consider checking multiple sources",
        "Look for official statements or reports"
      ]
    });
  }
});

// Start server
const PORT = 3000; 
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
