// Sample resumes and job posts for the homepage demo.
// People and companies are fictional. The demo scores them with the real engine.

export interface Sample {
  id: string;
  label: string;
  file: string;
  job: string;
  resume: string;
}

export const SAMPLES: Sample[] = [
  {
    id: 'design',
    label: 'Designer',
    file: 'maya-okafor.pdf',
    job: `Senior Product Designer
Lumen Health is hiring a Senior Product Designer to join our patient experience team.

What you'll do
- Own end-to-end product design for onboarding and care plans
- Run user research and usability testing with patients
- Contribute to and evolve our design system in Figma
- Partner with engineers and product managers across squads

Requirements
- 5+ years of experience in product design
- Expert in Figma and prototyping
- Experience with A/B testing and experimentation
- Strong communication and stakeholder management
- Accessibility (WCAG) knowledge

Nice to have
- Experience mentoring junior designers
- HTML/CSS knowledge
- Familiarity with Amplitude`,
    resume: `Maya Okafor
Product Designer · Lisbon · maya.okafor@mail.com · +351 912 345 678 · linkedin.com/in/mayaokafor

Summary
Product designer with 7 years in health and hospitality products, focused on research-led onboarding flows.

Experience
Product Designer, Lumen Health  2021 - Present
• Led the redesign of patient onboarding, cutting drop-off by 31% through user research and weekly testing
• Built and maintained the design system used by 4 product squads
• Shipped interactive prototypes in Figma for every major release
UX Designer, Tidepool Studio  2018 - 2021
• Designed booking flows for 12 hospitality clients with accessibility reviews
• Ran stakeholder workshops to align scope before build, saving 2 weeks per project

Education
BA Communication Design, University of Porto 2014 - 2018

Skills
Figma, prototyping, usability testing, design systems, HTML/CSS`,
  },
  {
    id: 'marketing',
    label: 'Marketer',
    file: 'karim-benali.docx',
    job: `Growth Marketing Manager
Fieldnote is a B2B SaaS tool for field service teams. We are looking for a Growth Marketing Manager to own acquisition.

Responsibilities
- Plan and run paid search and paid social campaigns
- Own lifecycle and email marketing from trial to paid
- Run A/B testing on landing pages to improve conversion rate optimization
- Report on pipeline and CAC with marketing analytics

Requirements
- 4+ years in growth or performance marketing for B2B SaaS
- Hands-on with Google Ads, LinkedIn Ads and HubSpot
- Strong with Google Analytics and SQL
- Excellent copywriting

Bonus
- Experience with Webflow
- French or Spanish`,
    resume: `Karim Benali
Marketing Manager · Casablanca · karim.benali@mail.com · +212 661 234 567

Profile
Marketer with 6 years in B2B software, from content to paid campaigns.

Experience
Marketing Manager, Tarmac Logistics  2022 - Present
• Responsible for social media and the company newsletter
• Launched Google Ads campaigns that brought 1,200 trial sign-ups in 6 months
• Rebuilt onboarding emails in HubSpot, raising trial to paid conversion from 9% to 14%
Content Marketer, Orbit Apps  2019 - 2022
• Wrote 80+ blog posts and case studies for a B2B SaaS audience
• Helped with the website relaunch on WordPress

Education
Master in Marketing, ISCAE Casablanca 2017 - 2019

Skills
Copywriting, SEO, HubSpot, Google Ads, content strategy, French, Arabic, English`,
  },
  {
    id: 'engineering',
    label: 'Engineer',
    file: 'lena-hoffmann.pdf',
    job: `Backend Engineer
Parcelly builds delivery software for regional couriers. Join the platform team.

What you will work on
- Design and build REST APIs and event-driven services
- Own services running on AWS with Docker and Kubernetes
- Improve observability and on-call quality

You have
- 3+ years building backend systems in Go or Python
- PostgreSQL and Redis in production
- Experience with Kafka or another message queue
- CI/CD and infrastructure as code with Terraform

Nice to have
- gRPC
- Experience mentoring other engineers`,
    resume: `Lena Hoffmann
Backend Engineer · Berlin · lena.hoffmann@mail.com · +49 151 2345 6789 · github.com/lenahoff

Experience
Software Engineer, Routewise  2021 - Present
• Built REST APIs in Python and FastAPI serving 3M requests a day
• Moved 14 services to Kubernetes on AWS, cutting deploy time from 40 to 8 minutes
• Introduced Kafka for order events and on-call dashboards in Grafana
• Mentored 2 junior engineers through their first year
Junior Developer, Stackfield  2019 - 2021
• Maintained PostgreSQL schemas and Redis caching for the billing service
• Wrote CI/CD pipelines in GitHub Actions with Terraform

Education
BSc Computer Science, TU Berlin 2015 - 2019

Skills
Python, Golang, PostgreSQL, Redis, Kafka, Docker, Kubernetes, AWS, Terraform, gRPC`,
  },
];
