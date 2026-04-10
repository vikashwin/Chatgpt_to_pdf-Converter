document.addEventListener('DOMContentLoaded', () => {
    // Load saved settings
    chrome.storage.sync.get({
      removeHeaderFooter: true,
      removeBackground: true,
      preserveFormatting: true,
      marginSize: '15mm',
      paperSize: 'A4',
      pageOrientation: 'portrait'
    }, (items) => {
      document.getElementById('removeHeaderFooter').checked = items.removeHeaderFooter;
      document.getElementById('removeBackground').checked = items.removeBackground;
      document.getElementById('preserveFormatting').checked = items.preserveFormatting;
      document.getElementById('marginSize').value = items.marginSize;
      document.getElementById('paperSize').value = items.paperSize;
      document.getElementById('pageOrientation').value = items.pageOrientation;
    });
  
    // Save settings
    document.getElementById('saveConfig').addEventListener('click', () => {
      const settings = {
        removeHeaderFooter: document.getElementById('removeHeaderFooter').checked,
        removeBackground: document.getElementById('removeBackground').checked,
        preserveFormatting: document.getElementById('preserveFormatting').checked,
        marginSize: document.getElementById('marginSize').value,
        paperSize: document.getElementById('paperSize').value,
        pageOrientation: document.getElementById('pageOrientation').value
      };
  
      chrome.storage.sync.set(settings, () => {
        const status = document.getElementById('status');
        status.textContent = 'Settings saved!';
        setTimeout(() => status.textContent = '', 2000);
      });
    });
  });


  document.getElementById('backButton').addEventListener('click', function() {
    // Redirect to popup.html
    window.location.href = 'popup.html';
  });