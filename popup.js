// content.js (updated version)
document.getElementById('saveChatGPT').addEventListener('click', async () => {
  const status = document.getElementById('status');
  status.textContent = "Collecting all ChatGPT messages...";
  
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    // First ensure all content is loaded by scrolling to bottom
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      function: async () => {
        await new Promise(resolve => {
          let lastHeight = 0;
          let sameHeightCount = 0;
          
          const scrollInterval = setInterval(() => {
            window.scrollTo(0, document.body.scrollHeight);
            const newHeight = document.body.scrollHeight;
            
            if (newHeight === lastHeight) {
              sameHeightCount++;
              if (sameHeightCount > 3) {
                clearInterval(scrollInterval);
                setTimeout(resolve, 1000);
              }
            } else {
              sameHeightCount = 0;
              lastHeight = newHeight;
            }
          }, 500);
        });
      }
    });

    // Then capture all content
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      function: captureEntireChatGPT
    });
    
    status.textContent = "Preparing complete PDF...";
  } catch (error) {
    console.error("Error:", error);
    status.textContent = "Error: " + error.message;
  }
});

async function captureEntireChatGPT() {
  // Get user settings
  const settings = await new Promise(resolve => {
    chrome.storage.sync.get({
      removeHeaderFooter: true,
      removeBackground: true,
      preserveFormatting: true,
      marginSize: '15mm',
      pageOrientation: 'portrait',
      includeTimestamp: true
    }, resolve);
  });

  // 1. COLLECT ALL MESSAGES
  const messageContainers = Array.from(document.querySelectorAll('.group.w-full'));
  const markdownContents = Array.from(document.querySelectorAll('.markdown.prose'));
  
  if (messageContainers.length === 0 && markdownContents.length === 0) {
    alert("No ChatGPT messages found! Try scrolling to load all content first.");
    return;
  }

  // 2. CREATE PRINT WINDOW
  const printWindow = window.open('', '_blank');
  
  // 3. CHATGPT-SPECIFIC PRINT STYLES
  const printStyles = `
  <style>
    @page {
      size: A4 ${settings.pageOrientation};
      margin: ${settings.marginSize};
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
      line-height: 1.6;
      color: #374151;
      padding-top: 0 !important;
      padding-bottom: 0 !important;
      margin: 0 auto;
      max-width: 800px;
      ${settings.removeBackground ? 'background: white !important;' : ''}
    }

    html, body {
      height: auto !important;
      margin-top: 0 !important;
    }

    .message-container {
      page-break-inside: avoid;
      break-inside: avoid-page;
      margin-bottom: 1.5em;
      padding: 1em;
      border-radius: 0.5em;
    }

    .empty-message {
      display: none !important;
    }

    .user-message {
      background: ${settings.removeBackground ? 'white' : '#f3f4f6'};
      border-left: 4px solid #10a37f;
    }

    .ai-message {
      background: ${settings.removeBackground ? 'white' : '#f9fafb'};
      border-left: 4px solid #d1d5db;
    }

    pre {
      ${settings.preserveFormatting ? `
        background: #f3f4f6 !important;
        padding: 1em !important;
        border-radius: 0.5em;
        overflow-x: auto;
        white-space: pre-wrap !important;
        word-wrap: break-word !important;
        page-break-inside: avoid;
      ` : ''}
    }

    table {
      width: 100%;
      border-collapse: collapse;
      margin: 1em 0;
      page-break-inside: avoid;
    }

    th, td {
      border: 1px solid #ddd;
      padding: 8px;
    }

    img {
      max-width: 100% !important;
      height: auto !important;
      page-break-inside: avoid;
    }

    .katex, .katex-display {
      overflow-x: auto;
      overflow-y: hidden;
    }

    h1 {
      margin: 0.5em 0 0.5em 0 !important;
      font-size: 1.5em;
    }

    .meta-info {
      color: #6b7280;
      margin: 0 0 1em 0;
      font-size: 0.9em;
    }

    @media print {
      body {
        padding-top: 0 !important;
        padding-bottom: 0 !important;
        margin-top: 0 !important;
      }

      html, body {
        height: auto !important;
        overflow: visible !important;
      }

      .message-container {
        margin-bottom: 1em;
      }
    }
  </style>
`;


  // 4. BUILD HTML CONTENT
  let htmlContent = '';
  let messageCount = 0;
  
  // Process message containers first
  messageContainers.forEach(container => {
    const message = container.querySelector('.markdown.prose') || container;
    const isAI = container.classList.contains('bg-gray-50');
    const messageText = message.textContent.trim();
    
    // Skip empty messages
    if (!messageText) {
      return;
    }
    
    messageCount++;
    htmlContent += `
      <div class="message-container ${isAI ? 'ai-message' : 'user-message'}">
        ${message.innerHTML}
      </div>
    `;
  });
  
  // Process standalone markdown content (for older ChatGPT versions)
  markdownContents.forEach(message => {
    if (!messageContainers.some(container => container.contains(message))) {
      const messageText = message.textContent.trim();
      if (!messageText) return;
      
      messageCount++;
      htmlContent += `
        <div class="message-container ai-message">
          ${message.innerHTML}
        </div>
      `;
    }
  });

  // Generate filename with date/time
  const now = new Date();
  const dateString = now.toISOString()
    .replace(/[:.]/g, '-')
    .replace('T', '_')
    .slice(0, 19);
  const filename = `ChatGPT-Conversation-${dateString}.pdf`;

  // 5. RENDER IN PRINT WINDOW
  printWindow.document.open();
  printWindow.document.write(`
    <html>
      <head>
        <title>${filename.replace('.pdf', '')}</title>
        ${printStyles}
      </head>
      <body>
        <h1>ChatGPT Conversation</h1>
        <div class="meta-info">
          Saved on ${now.toLocaleString()} • ${messageCount} messages
        </div>
        ${htmlContent || '<p>No message content found</p>'}
        <script>
          document.title = "${filename.replace('.pdf', '')}";
  
          window.onafterprint = function() {
            window.close();
          };
  
          setTimeout(() => {
            if (!window.closed) {
              window.close();
            }
          }, 5000);
        </script>
      </body>
    </html>
  `);
  
  printWindow.document.close();

  // 6. ENSURE PROPER PRINTING
  printWindow.onload = function() {
    // Remove any empty containers that might cause blank space
    const emptyContainers = printWindow.document.querySelectorAll('.message-container:empty');
    emptyContainers.forEach(container => {
      container.classList.add('empty-message');
    });

    setTimeout(() => {
      printWindow.print();
      
      // Close after printing if needed
      setTimeout(() => {
        if (!printWindow.closed) {
          printWindow.close();
        }
      }, 3000);
    }, 1000); // Reduced wait time for rendering
  };
}