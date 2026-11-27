"use client";

import { ChevronRight, ArrowLeft } from 'lucide-react';

export default function PrivacyPolicy() {
  return (
    <main className="min-h-screen bg-white">
      {/* Hero Section */}
      <div className="relative bg-gradient-to-r from-emerald-800 to-emerald-600 text-white">
        <div className="container mx-auto px-4 py-24 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl text-center">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
              Privacy Policy
            </h1>
            <p className="mt-6 text-xl text-emerald-100">
              Learn how we protect your personal information across all services.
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

      {/* Content */}
      <div className="container mx-auto px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <div className="prose prose-emerald max-w-none">
            <section className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">1. Introduction</h2>
              <p className="text-gray-700">
                Welcome to NAVIO. This Privacy Policy describes how we collect, use, and protect your personal data across our four modules: Ride, Grocery, Food, and Shopping. By using our app, you agree to the terms outlined in this policy.
              </p>
            </section>

            <section className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">2. Information We Collect</h2>
              <p className="text-gray-700 mb-2">We may collect the following types of data:</p>
              <ul className="list-disc pl-6 text-gray-700">
                <li>Personal information (name, phone number, email, address)</li>
                <li>Location data (for ride tracking and deliveries)</li>
                <li>Payment details (via secure third-party services)</li>
                <li>Device information and usage behavior</li>
              </ul>
            </section>

            <section className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">3. How We Use Your Information</h2>
              <ul className="list-disc pl-6 text-gray-700">
                <li>To process orders and ride bookings</li>
                <li>To enable delivery and real-time tracking</li>
                <li>To improve app performance and personalization</li>
                <li>To send notifications and promotional messages</li>
                <li>To comply with legal obligations</li>
              </ul>
            </section>

            <section className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">4. Location Access</h2>
              <p className="text-gray-700">
                We access your device's location only while the app is in use or when actively tracking a ride or delivery. You can manage location permissions from your device settings.
              </p>
            </section>

            <section className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">5. Data Sharing</h2>
              <p className="text-gray-700">
                We do not sell your personal information. We may share necessary data only with:
              </p>
              <ul className="list-disc pl-6 text-gray-700">
                <li>Drivers and delivery agents (for service fulfillment)</li>
                <li>Payment processors</li>
                <li>Analytics and customer support providers</li>
                <li>Legal authorities if required by law</li>
              </ul>
            </section>

            <section className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">6. Data Security</h2>
              <p className="text-gray-700">
                We use industry-standard security practices to protect your data. However, no system is completely secure. We recommend using strong passwords and updating your app regularly.
              </p>
            </section>

            <section className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">7. Your Rights</h2>
              <p className="text-gray-700">
                You have the right to:
              </p>
              <ul className="list-disc pl-6 text-gray-700">
                <li>Access or update your personal data</li>
                <li>Request deletion of your account</li>
                <li>Manage notification and location settings</li>
              </ul>
            </section>

            <section className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">8. Children's Privacy</h2>
              <p className="text-gray-700">
                Our services are not intended for children under 13. We do not knowingly collect data from minors.
              </p>
            </section>

            <section className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">9. Changes to This Policy</h2>
              <p className="text-gray-700">
                We may update this policy occasionally. You will be notified via the app or email when significant changes are made.
              </p>
            </section>

            <section className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">10. Contact Us</h2>
              <p className="text-gray-700">
                If you have any questions or concerns regarding your privacy, please contact us at:
              </p>
              <ul className="list-none pl-0 text-gray-700 mt-2">
                <li><strong>Email:</strong> support@navio.com</li>
                <li><strong>Address:</strong> Usa</li>
              </ul>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
