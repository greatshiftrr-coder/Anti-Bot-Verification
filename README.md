# Anti-Bot Pattern Captcha

A beautiful, distinctive pattern-drawing captcha component for React.

## Usage

This package provides a reusable `<AntiBotCaptcha />` component. Developers can use it to verify users before permitting sensitive actions or redirecting them back to a secure page.

### 1. Installation

If published to NPM, you would install it like this:

```bash
npm install antibot-pattern-captcha
```

*(Note: Currently, you can drop the `AntiBotCaptcha.tsx` component directly into your `src/components/` folder.)*

### 2. Basic Example

Import the component into your React app and provide `onSuccess` and `onFailure` callbacks:

```tsx
import { AntiBotCaptcha } from './components/AntiBotCaptcha';

function MyLoginFlow() {
  const handleBotVerificationSuccess = () => {
    // Human verified! 
    console.log("Verification passed!");
    // You can redirect the user or unlock the form here
  };

  const handleBotVerificationFailed = () => {
    console.log("Verification failed, please try again.");
  };

  return (
    <div className="my-app-container">
      <h2>Complete the captcha to continue</h2>
      
      <AntiBotCaptcha 
        onSuccess={handleBotVerificationSuccess} 
        onFailure={handleBotVerificationFailed}
      />
      
    </div>
  );
}
```

### 3. Redirection Example (As currently set up)

In `App.tsx`, we set up a common OAuth-style redirection pattern. When a user visits your app via a URL like `https://your-app.com/?redirect=https://their-website.com/success`, the app will automatically read the URL parameter and send them back upon success:

```tsx
import { AntiBotCaptcha } from './components/AntiBotCaptcha';

export default function App() {
  const handleSuccess = () => {
    // 1. Grab the current URL parameters
    const params = new URLSearchParams(window.location.search);
    const redirectUrl = params.get('redirect');
    
    // 2. If a redirect URL was provided, send the user there after a brief delay
    if (redirectUrl) {
      setTimeout(() => {
        window.location.href = redirectUrl;
      }, 1500);
    }
  };

  return <AntiBotCaptcha onSuccess={handleSuccess} />;
}
```

## Props

- `onSuccess?: () => void`: Fired when the user successfully memorizes and repeats the pattern.
- `onFailure?: () => void`: Fired when the user inputs the wrong pattern.
- `className?: string`: Pass custom Tailwind classes to control the container layout.
