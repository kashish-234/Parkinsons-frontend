'use client'

import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { ArrowRight, ChevronDown, Search , Brain} from 'lucide-react'

export default function HomePage() {
return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Navigation */}
      <nav className="fixed top-0 z-20 w-full bg-white">
        <div className="max-w-full px-8 py-2 flex justify-between items-center relative z-50">
          <Link href="/" className="flex items-center gap-2">
             <div className="rounded-lg ">
               <Image
                src="/favicon.png"
                alt="ParkinsonHub Logo"
                width={80}
                height={80} />
            </div>
            <span className="font-bold text-xl">ParkinsonML</span>
       </Link>
          <div className="flex items-center gap-8 text-md font-medium">
            <Link href="#about" className="text-slate-600 hover:text-slate-900">About us</Link>
            <Link href="#features" className="text-slate-600 hover:text-slate-900">Features</Link>
            <Link href="#footer" className="text-slate-600 hover:text-slate-900">Contact</Link>
          
          <Button asChild className="bg-slate-900 hover:bg-primary text-white px-6">
            <Link href="/auth/login">Sign In</Link>
          </Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative -mt-16 pt-32 pb-0 overflow-visible min-h-screen flex items-center">
        <div className="w-full px-8 py-20 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            {/* Left Content */}
            <div className="space-y-8">
              <div className="space-y-6">
                <h1 className="text-6xl lg:text-7xl font-bold tracking-tight leading-tight text-slate-900">
                  Concerned About Parkinson's Symptoms?
                </h1>
              </div>

              <p className="text-base text-slate-600 leading-relaxed max-w-md">
                Use ParkinsonML to better understand symptoms and access helpful resources.
              </p>

              <div>
                <Button asChild className="bg-slate-900 hover:bg-primary text-white px-8 py-3 text-base font-semibold">
                  <Link href="/auth/register">
                    Get Started
                  </Link>
                </Button>
              </div>
            </div>

            {/* Right Visual */}
            <div className="relative hidden lg:flex items-center justify-center h-full">
              <Image
                src="/parkinsons-heros.png"
                alt="Parkinson's support illustration"
                width={600}
                height={600}
                className="object-contain"
                priority
              />
            </div>
          </div>
        </div>
      </section>

      {/* Info Section */}
      <section id="about" className="py-12 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
            {/* Left - Image */}
            <div className="relative hidden lg:block">
              <Image
                src="/image.png"
                alt="Parkinson's assessment visualization"
                width={500}
                height={500}
                className="w-full"
              />
            </div>
            
            {/* Right - Content */}
            <div className="space-y-4">
              <div className="space-y-2">
                <h2 className="text-4xl lg:text-5xl font-bold text-slate-900 leading-tight">
                  Parkinson&apos;s Assessment Through Multimodal ML
                </h2>
              </div>
              
              <p className="text-lg text-slate-600">
                Our platform integrates multimodal biomarkers including speech analysis, gait assessment, handwriting patterns, and advanced neuroimaging to deliver accurate diagnostic insights. Each assessment is reviewed by leading neurologists to ensure clinical precision.
              </p>

              <div className="space-y-4 pt-4">
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-1 bg-[oklch(64.596%_0.11416_302.964)]"></div>
                  <div>
                    <h4 className="font-semibold text-slate-900 mb-1">Multimodal Analysis</h4>
                    <p className="text-slate-600 text-sm">Six complementary biomarkers for comprehensive evaluation</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-1 bg-[oklch(64.596%_0.11416_302.964)]"></div>
                  <div>
                    <h4 className="font-semibold text-slate-900 mb-1">Secure & Compliant</h4>
                    <p className="text-slate-600 text-sm">HIPAA-compliant platform with advanced data protection</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id = "features"className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Our Features</h2>
            <p className="text-lg text-slate-600">Comprehensive care for every stage of diagnosis and treatment</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[
                {
                  title: 'Multimodal Analysis',
                  description: 'Combines speech, gait, handwriting, finger tapping, sleep, and neuroimaging data for comprehensive Parkinson\'s assessment'
                },
                {
                  title: 'AI-Powered Prediction',
                  description: 'Advanced machine learning models deliver accurate Parkinson\'s risk predictions from diverse biomarker inputs'
                },
                {
                  title: 'Automated Reports',
                  description: 'Generates detailed clinical reports with prediction outcomes, insights, and modality-specific findings'
                },
                {
                  title: 'Neuroimaging Intelligence',
                  description: 'Processes MRI and DaT-SPECT scans using deep learning techniques to extract meaningful diagnostic features'
                }
              ].map((service, index) => (
              <div key={index} className="bg-white p-8 rounded-lg border border-slate-200 hover:border-purple-400 transition group">
                <h3 className="text-xl font-bold mb-3 group-hover:text-purple-400 transition">{service.title}</h3>
                <p className="text-slate-600">{service.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer id ="footer" className="py-12 bg-white">
        <div className="border-t border-slate-200 mx-auto px-4 sm:px-6 lg:px-8">
          <div className="pt-8 flex flex-col sm:flex-row justify-between items-center text-sm text-slate-600">
            <p>&copy; 2026 ParkinsonHub. All rights reserved.</p>
            <div className="flex gap-6 mt-4 sm:mt-0">
              <Link href="#" className="hover:text-teal-600 transition">Twitter</Link>
              <Link href="#" className="hover:text-teal-600 transition">LinkedIn</Link>
              <Link href="#" className="hover:text-teal-600 transition">GitHub</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}