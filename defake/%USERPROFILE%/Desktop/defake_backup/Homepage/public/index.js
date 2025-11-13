// Service Worker Registration
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' })
      .then(registration => {
        console.log('ServiceWorker registration successful with scope: ', registration.scope);
        
        // Check for updates
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          console.log('Service worker update found!');
          
          newWorker.addEventListener('statechange', () => {
            console.log('New service worker state:', newWorker.state);
          });
        });
      })
      .catch(error => {
        console.error('ServiceWorker registration failed: ', error);
      });
  });
}

document.addEventListener('DOMContentLoaded', function() {
    console.log('Script starting...'); // Debug log

    const checkButton = document.getElementById('checkButton');
    const newsInput = document.getElementById('newsInput');
    const verdictMessage = document.getElementById('verdictMessage');
    const credibilityScore = document.getElementById('credibilityScore');

    console.log('Elements found:', { 
        checkButton: !!checkButton, 
        newsInput: !!newsInput, 
        verdictMessage: !!verdictMessage,
        credibilityScore: !!credibilityScore
    });

    if (!checkButton || !newsInput || !verdictMessage || !credibilityScore) {
        console.error('Required elements not found!');
        return;
    }

    function updateCredibilityScore(score, factors) {
        if (score === null) {
            credibilityScore.innerHTML = '';
            return;
        }

        const scoreHtml = `
            <div class="score-display">
                <div class="score-circle">${score}</div>
                <div>
                    <h3>Credibility Score</h3>
                    <p>Out of 100</p>
                </div>
            </div>
            <div class="score-factors">
                <h4>Contributing Factors:</h4>
                <ul>
                    ${factors.map(factor => `<li>${factor}</li>`).join('')}
                </ul>
            </div>
        `;
        credibilityScore.innerHTML = scoreHtml;
    }

    checkButton.addEventListener('click', async function(e) {
        e.preventDefault(); // Prevent any default form submission
        console.log('Check button clicked');

        const input = newsInput.value.trim();
        console.log('Input value:', input);

        if (!input) {
            verdictMessage.textContent = 'Please enter some text to check';
            verdictMessage.style.color = '#DC2626';
            updateCredibilityScore(null, []);
            return;
        }

        try {
            console.log('Sending request to /check-news');
            const response = await fetch('/check-news', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ newsInput: input })
            });

            console.log('Response status:', response.status);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            console.log('Response data:', data);

            verdictMessage.textContent = data.message;
            verdictMessage.style.color = data.color;
            updateCredibilityScore(data.score, data.factors);
        } catch (error) {
            console.error('Error details:', error);
            verdictMessage.textContent = 'Error checking news. Please try again.';
            verdictMessage.style.color = '#DC2626';
            updateCredibilityScore(null, []);
        }
    });

    console.log('Setup complete'); // Debug log
});