import { Link } from 'react-router-dom';
import { Testimonials } from '../components/service';
import Icon from '../components/Icon';
import '../home.css';
import { useSeo } from '../lib/seo';

export default function TestimonialsPage() {
  useSeo({ title: "Customer reviews & video testimonials | Karigari Jaipur", description: "Read and watch what Jaipur customers say about Karigari's doorstep tailoring and ready-to-wear clothing.", path: '/testimonials' });
  return (
    <div className="page">
      <Testimonials layout="grid" showAllLink={false} empty={<div className="container section center"><h1>Stories</h1><p className="muted">Customer stories will appear here soon.</p></div>} />
      <div className="center">
        <Link to="/book" className="btn btn-primary btn-lg">Book your tailor <Icon name="arrowRight" size={16} /></Link>
      </div>
    </div>
  );
}
