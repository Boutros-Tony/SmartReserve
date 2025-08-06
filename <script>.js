<script>
document.addEventListener('DOMContentLoaded', function() {
  // Target your exact form
  const form = document.getElementById('wf-form-Contact-English');
  
  if(form) {
    // Completely disconnect from Webflow by removing all their attributes
    form.removeAttribute('data-wf-element-id');
    form.removeAttribute('data-name');
    form.removeAttribute('method');
    
    // Get Webflow's success/error message elements
    const successDiv = form.parentElement.querySelector('.w-form-done');
    const errorDiv = form.parentElement.querySelector('.w-form-fail');
    
    // Get the submit button
    const submitButton = form.querySelector('input[type="submit"]');
    
    // Create a completely new submit button to replace the existing one
    if(submitButton) {
      const newButton = document.createElement('button');
      newButton.textContent = submitButton.value || 'Submit';
      newButton.className = submitButton.className;
      newButton.style.cssText = submitButton.style.cssText;
      
      // Replace the original submit button
      submitButton.parentNode.replaceChild(newButton, submitButton);
      
      // Add our custom click handler
      newButton.addEventListener('click', handleSubmission);
    }
    
    // Also prevent the form submit event as a fallback
    form.addEventListener('submit', function(e) {
      e.preventDefault();
      return false;
    });
    
    function handleSubmission(e) {
      e.preventDefault();
      
      const email = 'info@helem.net'; // Replace with your actual email
      
      // Get form values
      const feedbackType = form.querySelector('input[type="radio"]:checked')?.value || 'Not specified';
      const name = form.querySelector('input[placeholder="Name"]')?.value;
      const emailValue = form.querySelector('input[type="email"]')?.value;
      const subject = form.querySelector('input[placeholder="Subject"]')?.value;
      const message = form.querySelector('textarea')?.value;
      
      fetch(`https://formsubmit.co/ajax/${email}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          feedback_type: feedbackType,
          name: name,
          email: emailValue,
          subject: subject,
          message: message
        })
      })
      .then(response => response.json())
      .then(data => {
        form.reset();
        form.style.display = 'none';
        if(successDiv) successDiv.style.display = 'block';
      })
      .catch(error => {
        console.error('Error:', error);
        if(errorDiv) errorDiv.style.display = 'block';
      });
    }
  }
});
</script>

<script>
document.addEventListener('DOMContentLoaded', function() {
  // Target your exact form
  const form = document.getElementById('email-form');
  
  if(form) {
    // Completely disconnect from Webflow by removing all their attributes
    form.removeAttribute('data-wf-element-id');
    form.removeAttribute('data-name');
    form.removeAttribute('method');
    
    // Get Webflow's success/error message elements
    const successDiv = form.parentElement.querySelector('.w-form-done');
    const errorDiv = form.parentElement.querySelector('.w-form-fail');
    
    // Get the submit button
    const submitButton = form.querySelector('input[type="submit"]');
    
    // Create a completely new submit button to replace the existing one
    if(submitButton) {
      const newButton = document.createElement('button');
      newButton.textContent = submitButton.value || 'Submit';
      newButton.className = submitButton.className;
      newButton.style.cssText = submitButton.style.cssText;
      
      // Replace the original submit button
      submitButton.parentNode.replaceChild(newButton, submitButton);
      
      // Add our custom click handler
      newButton.addEventListener('click', handleSubmission);
    }
    
    // Also prevent the form submit event as a fallback
    form.addEventListener('submit', function(e) {
      e.preventDefault();
      return false;
    });
    
    function handleSubmission(e) {
      e.preventDefault();
      
      const email = 'info@helem.net'; // Replace with your actual email
      
      // Get form values
      const feedbackType = form.querySelector('input[type="radio"]:checked')?.value || 'Not specified';
      const name = form.querySelector('input[placeholder="الاسم"]')?.value;
      const emailValue = form.querySelector('input[type="email"]')?.value;
      const subject = form.querySelector('input[placeholder="الموضوع"]')?.value;
      const message = form.querySelector('textarea')?.value;
      
      fetch(`https://formsubmit.co/ajax/${email}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          feedback_type: feedbackType,
          name: name,
          email: emailValue,
          subject: subject,
          message: message
        })
      })
      .then(response => response.json())
      .then(data => {
        form.reset();
        form.style.display = 'none';
        if(successDiv) successDiv.style.display = 'block';
      })
      .catch(error => {
        console.error('Error:', error);
        if(errorDiv) errorDiv.style.display = 'block';
      });
    }
  }
});
</script>