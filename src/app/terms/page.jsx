"use client";

import Link from 'next/link';
import { ChevronRight, ArrowLeft } from 'lucide-react';

export default function TermsAndConditions() {
  return (
    <main className="min-h-screen bg-white">
      {/* Hero Section */}
      <div className="relative bg-gradient-to-r from-emerald-800 to-emerald-600 text-white">
        <div className="container mx-auto px-4 py-24 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl text-center">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
              Terms & Conditions
            </h1>
            <p className="mt-6 text-xl text-emerald-100">
              Please read these terms carefully before using our services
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
          <span className="font-medium text-gray-900">Terms & Conditions</span>
        </div>
      </div> */}

      {/* Content */}
      <div className="container mx-auto px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <div className="prose prose-emerald max-w-none">
            <section className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">1. Introduction</h2>
              <p className="text-gray-700 mb-4">
                Welcome to Navio. These Terms and Conditions govern your use of our website, products, and services. By accessing or using Navio, you agree to be bound by these Terms. If you disagree with any part of these terms, please do not use our services.
              </p>
              <p className="text-gray-700">
                Navio is committed to providing authentic Halal-certified products and services that meet the highest standards of Islamic dietary requirements.
              </p>
            </section>

            <section className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">2. Use License</h2>
              <p className="text-gray-700 mb-4">
                Permission is granted to temporarily download one copy of the materials on Navio's website for personal, non-commercial transitory viewing only. This is the grant of a license, not a transfer of title, and under this license you may not:
              </p>
              <ul className="list-disc pl-6 text-gray-700 mb-4">
                <li className="mb-2">Modify or copy the materials;</li>
                <li className="mb-2">Use the materials for any commercial purpose;</li>
                <li className="mb-2">Attempt to decompile or reverse engineer any software contained on Navio's website;</li>
                <li className="mb-2">Remove any copyright or other proprietary notations from the materials;</li>
                <li>Transfer the materials to another person or "mirror" the materials on any other server.</li>
              </ul>
              <p className="text-gray-700">
                This license shall automatically terminate if you violate any of these restrictions and may be terminated by Navio at any time.
              </p>
            </section>

            <section className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">3. Halal Certification</h2>
              <p className="text-gray-700 mb-4">
                Navio guarantees that all products carrying our certification mark have been thoroughly inspected and meet the Islamic requirements for Halal. Our certification process involves:
              </p>
              <ul className="list-disc pl-6 text-gray-700 mb-4">
                <li className="mb-2">Inspection of facilities and manufacturing processes;</li>
                <li className="mb-2">Verification of ingredients and suppliers;</li>
                <li className="mb-2">Ongoing monitoring and periodic re-certification;</li>
                <li>Adherence to our strict quality control measures.</li>
              </ul>
              <p className="text-gray-700">
                The unauthorized use of our certification mark is strictly prohibited and may result in legal action.
              </p>
            </section>

            <section className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">4. Disclaimer</h2>
              <p className="text-gray-700 mb-4">
                The materials on Navio's website are provided on an 'as is' basis. Navio makes no warranties, expressed or implied, and hereby disclaims and negates all other warranties including, without limitation, implied warranties or conditions of merchantability, fitness for a particular purpose, or non-infringement of intellectual property or other violation of rights.
              </p>
              <p className="text-gray-700">
                Further, Navio does not warrant or make any representations concerning the accuracy, likely results, or reliability of the use of the materials on its website or otherwise relating to such materials or on any sites linked to this site.
              </p>
            </section>

            <section className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">5. Limitations</h2>
              <p className="text-gray-700">
                In no event shall Navio or its suppliers be liable for any damages (including, without limitation, damages for loss of data or profit, or due to business interruption) arising out of the use or inability to use the materials on Navio's website, even if Navio or a Navio authorized representative has been notified orally or in writing of the possibility of such damage.
              </p>
            </section>

            <section className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">6. Revisions and Errata</h2>
              <p className="text-gray-700">
                The materials appearing on Navio's website could include technical, typographical, or photographic errors. Navio does not warrant that any of the materials on its website are accurate, complete or current. Navio may make changes to the materials contained on its website at any time without notice. However, Navio does not make any commitment to update the materials.
              </p>
            </section>

            <section className="mb-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">7. Governing Law</h2>
              <p className="text-gray-700">
                These terms and conditions are governed by and construed in accordance with the laws of Usa, and you irrevocably submit to the exclusive jurisdiction of the courts in that location.
              </p>
            </section>
          </div>
          {/* <div className="mt-12 text-center">
            <p className="text-gray-600 mb-6">
              Last updated: June 1, 2025
            </p>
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
      {/* Footer */}
      {/* <footer className="bg-gray-50 border-t border-gray-200">
        <div className="container mx-auto px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Navio</h3>
              <p className="text-gray-600">
                Providing authentic Halal certification and services across World since 2010.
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
              <p className="text-gray-600 mb-2">info@navio.com</p>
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