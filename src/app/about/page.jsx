"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronRight, MapPin, Phone, Mail, ArrowLeft } from 'lucide-react';

export default function AboutUs() {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    window.addEventListener('scroll', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const teamMembers = [
    {
      name: "Dr. Aisha Khan",
      role: "Founder & CEO",
      bio: "Dr. Khan has over 15 years of experience in Halal certification and Islamic dietary laws. She founded Navio to ensure authentic Halal products are readily available.",
      image: "https://images.pexels.com/photos/5905497/pexels-photo-5905497.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2"
    },
    {
      name: "Mohammed Ali",
      role: "Head of Certification",
      bio: "With a background in Food Science and Islamic Studies, Mohammed ensures all certification processes adhere to the highest standards of both scientific rigor and religious requirements.",
      image: "https://images.pexels.com/photos/2379005/pexels-photo-2379005.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2"
    },
    {
      name: "Sarah Johnson",
      role: "Operations Director",
      bio: "Sarah oversees the day-to-day operations of Navio, ensuring efficient service delivery and maintaining strong relationships with certified businesses.",
      image: "https://images.pexels.com/photos/5905900/pexels-photo-5905900.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2"
    }
  ];

  return (
    <main className="min-h-screen bg-white">
      {/* Hero Section */}
      <div className="relative bg-gradient-to-r from-emerald-800 to-emerald-600 text-white">
        <div className="container mx-auto px-4 py-24 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl text-center">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
              About Navio
            </h1>
            <p className="mt-6 text-xl text-emerald-100">
              Ensuring authentic  across world since 2010
            </p>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 60">
            <path
              fill="#ffffff"
              fillOpacity="1"
              d="M0,32L120,26.7C240,21,480,11,720,16C960,21,1200,43,1320,53.3L1440,64L1440,320L1320,320C1200,320,960,320,720,320C480,320,240,320,120,320L0,320Z"
            ></path>
          </svg>
        </div>
      </div>

      {/* Breadcrumbs */}
      {/* <div className="container mx-auto px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center space-x-2 text-sm text-gray-500">
          <Link href="/" className="hover:text-emerald-600 transition-colors">
            Home
          </Link>
          <ChevronRight className="h-4 w-4" />
          <span className="font-medium text-gray-900">About Us</span>
        </div>
      </div> */}

      {/* Our Story */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">Our Story</h2>
            <div className="prose prose-emerald max-w-none text-gray-700">
              <p className="mb-4">
                Founded in 2010, Navio emerged from a vision to establish a trusted and reliable certification authority in world. What began as a small operation has grown into one of the country's most respected Halal certification organizations.
              </p>
              <p className="mb-4">
                Our founder, Dr. Aisha Khan, recognized the growing need for authentic Halal products in World's diverse communities. With a background in food science and Islamic studies, she assembled a team of experts committed to ensuring that world would have access to genuinely Halal-certified products.
              </p>
              <p>
                Today, Navio is recognized nationwide for its rigorous certification process, unwavering commitment to Islamic dietary principles, and dedication to supporting both businesses and consumers in the Halal marketplace.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Mission and Values */}
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">Our Mission & Values</h2>
            
            <div className="mb-12">
              <h3 className="text-xl font-semibold text-emerald-700 mb-4">Mission</h3>
              <p className="text-gray-700 mb-4">
                Navio is dedicated to providing authentic Halal certification services that uphold the highest standards of Islamic dietary requirements while supporting businesses in meeting the needs of consumers across World.
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-300">
                <h4 className="text-lg font-semibold text-gray-900 mb-3">Integrity</h4>
                <p className="text-gray-700">
                  We maintain the highest ethical standards in all our operations, ensuring transparency and accountability in our certification process.
                </p>
              </div>
              
              <div className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-300">
                <h4 className="text-lg font-semibold text-gray-900 mb-3">Authenticity</h4>
                <p className="text-gray-700">
                  We are committed to ensuring that all products bearing our certification genuinely meet Islamic dietary requirements without compromise.
                </p>
              </div>
              
              <div className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-300">
                <h4 className="text-lg font-semibold text-gray-900 mb-3">Excellence</h4>
                <p className="text-gray-700">
                  We strive for excellence in our services, constantly improving our processes and staying updated with the latest developments in Halal standards.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Our Team */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-3xl font-bold text-gray-900 mb-12 text-center">Meet Our Team</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
              {teamMembers.map((member, index) => (
                <div key={index} className="group">
                  <div className="relative overflow-hidden rounded-lg mb-4 aspect-w-3 aspect-h-4 bg-emerald-100">
                    <Image
                      src={member.image}
                      alt={member.name}
                      layout="fill"
                      objectFit="cover"
                      className="group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-1">{member.name}</h3>
                  <p className="text-emerald-600 font-medium mb-3">{member.role}</p>
                  <p className="text-gray-700">{member.bio}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Contact Information */}
      <section className="py-16 bg-emerald-50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl font-bold text-gray-900 mb-12">Get in Touch</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center mb-4">
                  <MapPin className="h-6 w-6 text-emerald-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Visit Us</h3>
                <p className="text-gray-700 text-center">
                  123 Street<br />
                  Toronto, ON M1M 1M1<br />
                  Usa
                </p>
              </div>
              
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center mb-4">
                  <Phone className="h-6 w-6 text-emerald-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Call Us</h3>
                <p className="text-gray-700">
                  +1 (416) 123-4567
                </p>
                <p className="text-gray-700">
                  Monday-Friday: 9am-5pm EST
                </p>
              </div>
              
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center mb-4">
                  <Mail className="h-6 w-6 text-emerald-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Email Us</h3>
                <p className="text-gray-700">
                  info@navio.com
                </p>
                <p className="text-gray-700">
                  certification@navio.com
                </p>
              </div>
            </div>
            
            {/* <div className="mt-12">
              <Link
                href="/"
                className="inline-flex items-center text-emerald-600 hover:text-emerald-800 transition-colors font-medium"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Home
              </Link>
            </div> */}
          </div>
        </div>
      </section>

      {/* Footer */}
      {/* <footer className="bg-gray-50 border-t border-gray-200">
        <div className="container mx-auto px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Navio</h3>
              <p className="text-gray-600">
                Providing authentic Halal certification and services across world since 2010.
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Links</h3>
              <ul className="space-y-2">
                <li>
                  <Link href="/" className="text-gray-600 hover:text-emerald-600 transition-colors">
                    Home
                  </Link>
                </li>
                <li>
                  <Link href="/about" className="text-gray-600 hover:text-emerald-600 transition-colors">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="text-gray-600 hover:text-emerald-600 transition-colors">
                    Terms & Conditions
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Contact Us</h3>
              <p className="text-gray-600 mb-2">123 Halal Street</p>
              <p className="text-gray-600 mb-2">Toronto, ON M1M 1M1</p>
              <p className="text-gray-600 mb-2">info@world.com</p>
              <p className="text-gray-600">+1 (416) 123-4567</p>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-gray-200 text-center">
            <p className="text-gray-500 text-sm">
              © {new Date().getFullYear()} Navio. All rights reserved.
            </p>
          </div>
        </div>
      </footer> */}
    </main>
  );
}