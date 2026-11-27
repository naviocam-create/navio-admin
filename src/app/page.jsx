
import Login from "./Auth/login";

export const metadata = {
  title: 'Login',
  description: 'Sign in to the Navio admin dashboard.',
};

export default function Home() {
  return (
    <div>
     <Login/>
    </div>
  );
}
