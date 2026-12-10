import { Link } from 'react-router'

import { useI18n } from '../lib/i18nContext'

type PageKey = 'about' | 'help' | 'contact' | 'terms' | 'privacy' | 'cookies'

type Section = {
  heading: string
  body: string
  points?: string[]
}

type InfoContent = {
  eyebrow: string
  title: string
  intro: string
  highlights?: { value: string; label: string }[]
  sections: Section[]
  cta?: { label: string; to: string; secondaryLabel?: string; secondaryTo?: string }
}

function getPages(locale: 'ka' | 'en'): Record<PageKey, InfoContent> {
  if (locale === 'en') {
    return {
      about: {
        eyebrow: 'About Darchi',
        title: 'Discover and book stays across Georgia',
        intro: 'Darchi connects travelers with boutique hotels, family guesthouses, and mountain lodges across 10 cities and resorts in Georgia — with real-time availability calendars, transparent nightly rates, and direct owner confirmation.',
        highlights: [
          { value: '10+', label: 'Cities & resorts' },
          { value: '100%', label: 'Verified guest reviews' },
          { value: '0%', label: 'Hidden booking fees' },
        ],
        sections: [
          {
            heading: 'Built for travelers',
            body: 'Compare rooms by city, dates, guest capacity, nightly price, and amenities. Every room displays an interactive availability calendar in Tbilisi time (UTC+4), and the nightly price is locked the moment you submit a booking request.',
            points: [
              'Real-time date availability with checkout-day turnover support.',
              'Save favorite properties to your wishlist and filter trips by status.',
              'Leave verified 1–5 star reviews only after completed stays.',
            ],
          },
          {
            heading: 'Built for hotel owners',
            body: 'Property owners manage listings, room inventory, photo galleries, and incoming requests from a single profile dashboard — without separate tools.',
            points: [
              'Submit new properties for moderation, pause availability anytime, and edit room details.',
              'Approve or reject pending requests with database-level overlap protection.',
              'Track confirmed revenue, monthly trends, approval rate, and ratings in Analytics.',
            ],
          },
          {
            heading: 'Reliability & security',
            body: 'Every booking confirmation runs inside a PostgreSQL transaction with row-level locking and database exclusion constraints to eliminate double-bookings, protected by session authentication and CSRF tokens.',
          },
        ],
        cta: {
          label: 'Explore hotels',
          to: '/hotels',
          secondaryLabel: 'List your hotel',
          secondaryTo: '/profile?tab=hotels',
        },
      },
      help: {
        eyebrow: 'Support Center',
        title: 'Frequently Asked Questions',
        intro: 'Everything you need to know about searching rooms, booking confirmation, cancellations, reviews, and managing your hotel on Darchi.',
        sections: [
          {
            heading: 'How do I book a room?',
            body: 'Create an account or sign in, open any room detail page, select your check-in and check-out dates on the calendar, review the total price, and submit your request. Your request starts in Pending status until the hotel owner confirms it.',
          },
          {
            heading: 'When is a date blocked on the calendar?',
            body: 'Only Confirmed bookings reserve nights on the availability calendar. Your checkout day is not counted as an occupied night, so another guest can check in on the same day.',
          },
          {
            heading: 'Can I cancel my booking?',
            body: 'Yes — both Pending and Confirmed bookings can be cancelled directly from Profile → My Bookings at any time before the check-in day (Asia/Tbilisi timezone). Cancellations are blocked on or after the check-in date. Cancelled stays remain visible in your History.',
          },
          {
            heading: 'Does a room price change affect my existing booking?',
            body: 'No. Darchi locks the nightly rate and calculates the total price when you create the request. Future price changes by the property owner never alter existing bookings.',
          },
          {
            heading: 'Who can leave a hotel review?',
            body: 'Only guests with a Confirmed booking whose check-out date has already passed can leave a verified review (one review per completed booking) from Profile → My Bookings → History.',
          },
          {
            heading: 'How do I list my hotel as an owner?',
            body: 'Sign in and go to Profile → My Hotels → Add Hotel. New properties enter Pending review and appear publicly once approved by an administrator. Updating a published hotel’s text or photo returns it for re-review, while pausing or unpausing it (Active toggle) keeps its published status.',
          },
        ],
        cta: {
          label: 'Browse rooms',
          to: '/rooms',
          secondaryLabel: 'Contact support',
          secondaryTo: '/contact',
        },
      },
      contact: {
        eyebrow: 'Get in touch',
        title: 'Contact & Support',
        intro: 'Have a question about a booking, listing moderation, or account access? Reach out using the channels below or check your booking status directly in your profile.',
        highlights: [
          { value: 'Mon – Sun', label: '09:00 – 21:00 (UTC+4)' },
          { value: '< 2 hrs', label: 'Average response time' },
          { value: 'Tbilisi', label: 'Georgia' },
        ],
        sections: [
          {
            heading: 'Guest support',
            body: 'For booking status updates, date questions, or cancellation guidance, first check Profile → My Bookings. You can also reach our guest desk at support@darchi.ge or +995 32 200 10 20.',
          },
          {
            heading: 'Partner & hotel onboarding',
            body: 'Need help publishing your property, uploading gallery photos, or managing multiple hotels? Write to partners@darchi.ge with your username and hotel name.',
          },
          {
            heading: 'Office location',
            body: 'Rustaveli Ave 24, Tbilisi 0108, Georgia. Please note that all reservations and cancellations are processed online through your Darchi account.',
          },
        ],
        cta: {
          label: 'Open FAQ',
          to: '/help',
          secondaryLabel: 'Go to Profile',
          secondaryTo: '/profile',
        },
      },
      terms: {
        eyebrow: 'Legal',
        title: 'Terms of Use',
        intro: 'Please read these terms carefully before using Darchi to search, request bookings, or list hospitality properties.',
        sections: [
          {
            heading: '1. Accounts & eligibility',
            body: 'You must provide accurate contact information (full name, email, and phone number) when registering. Keep your password confidential; you are responsible for activity performed under your account.',
          },
          {
            heading: '2. Booking requests & confirmation',
            body: 'Submitting a booking creates a Pending request and fixes the nightly and total price. A reservation becomes binding only once confirmed by the property owner. Duplicate overlapping Pending requests by the same guest for the same room are automatically blocked.',
          },
          {
            heading: '3. Cancellations',
            body: 'Guests may cancel Pending or Confirmed bookings online strictly before the check-in date (calculated in Asia/Tbilisi time). Once the check-in day starts, cancellation via the platform is disabled.',
          },
          {
            heading: '4. Property owner responsibilities',
            body: 'Owners must keep room availability, descriptions, capacities, and pricing accurate. Owners cannot book rooms in their own properties. Content edits on published hotels undergo administrative review.',
          },
          {
            heading: '5. Reviews & conduct',
            body: 'Reviews must reflect genuine completed stays and remain respectful. Administrators may moderate or remove content that violates platform guidelines.',
          },
        ],
      },
      privacy: {
        eyebrow: 'Legal',
        title: 'Privacy Policy',
        intro: 'We collect only the personal data necessary to operate accounts, process booking requests, and enable communication between guests and hotel owners.',
        sections: [
          {
            heading: 'Data we collect',
            body: 'When you register or submit a booking, we store your name, username, email address, phone number, booking dates, and contact details provided on the booking form.',
          },
          {
            heading: 'How we use your data',
            body: 'Your information is used strictly to manage your session, share guest contact details with the owner of the hotel you booked, send booking status notifications, and prevent abuse (rate limiting).',
            points: [
              'Passwords are stored exclusively as salted cryptographic hashes (PBKDF2).',
              'We never sell or rent your personal contact details to third parties.',
            ],
          },
          {
            heading: 'Managing your account data',
            body: 'You can view and update your personal details or change your password anytime from Profile → Personal Info. For account deletion inquiries, contact support@darchi.ge.',
          },
        ],
      },
      cookies: {
        eyebrow: 'Legal',
        title: 'Cookies & Local Storage',
        intro: 'Darchi uses strictly necessary cookies for authentication and security — no advertising or cross-site tracking cookies.',
        sections: [
          {
            heading: 'Session cookie (sessionid)',
            body: 'An HttpOnly, SameSite=Lax cookie set by Django when you sign in. It keeps you authenticated across pages and is cleared immediately when you sign out.',
          },
          {
            heading: 'CSRF protection cookie (csrftoken)',
            body: 'Protects every form submission (registration, login, bookings, hotel management, reviews, and favorites) against Cross-Site Request Forgery attacks.',
          },
          {
            heading: 'Language & theme preferences (localStorage)',
            body: 'We store your chosen interface language (KA or EN) and color theme (light or dark) locally in your browser so your preferences persist between visits.',
          },
        ],
      },
    }
  }

  return {
    about: {
      eyebrow: 'დარჩის შესახებ',
      title: 'სასტუმროებისა და ნომრების მარტივი დაჯავშნა საქართველოში',
      intro: '„დარჩი“ აკავშირებს მოგზაურებს ბუტიკურ სასტუმროებთან, საოჯახო სახლებთან და სამთო შალეებთან საქართველოს 10 ქალაქსა და კურორტში — რეალური კალენდრით, გამჭვირვალე ფასებითა და მფლობელის პირდაპირი დადასტურებით.',
      highlights: [
        { value: '10+', label: 'ქალაქი და კურორტი' },
        { value: '100%', label: 'ვერიფიცირებული შეფასებები' },
        { value: '0%', label: 'ფარული საკომისიო' },
      ],
      sections: [
        {
          heading: 'შექმნილია სტუმრებისთვის',
          body: 'მოძებნე ნომრები ქალაქით, თარიღებით, სტუმრების რაოდენობით, ფასითა და კეთილმოწყობით. თითოეულ ნომერს აქვს თავისუფალი ღამეების კალენდარი თბილისის დროით, ხოლო ღამის ფასი ფიქსირდება მოთხოვნის გაგზავნისთანავე.',
          points: [
            'რეალური ხელმისაწვდომობის კალენდარი გასვლის დღის გათვალისწინებით.',
            'რჩეული სასტუმროების სია და ჯავშნების მართვა ერთ პროფილში.',
            '1–5 ვარსკვლავიანი ვერიფიცირებული შეფასებები მხოლოდ დასრულებული ვიზიტის შემდეგ.',
          ],
        },
        {
          heading: 'შექმნილია სასტუმროს მფლობელებისთვის',
          body: 'მფლობელები ერთი კაბინეტიდან მართავენ სასტუმროებს, ნომრებს, გალერეის ფოტოებს, შემოსულ მოთხოვნებსა და ანალიტიკას — დამატებითი პროგრამების გარეშე.',
          points: [
            'ახალი სასტუმროს განაცხადის გაგზავნა, დროებითი გამორთვა და კეთილმოწყობების მართვა.',
            'შემოსული მოთხოვნების დადასტურება ან უარყოფა ორმაგი ჯავშნისგან სრული დაცვით.',
            'შემოსავლების, თვიური დინამიკის, დადასტურების მაჩვენებლისა და რეიტინგის ანალიტიკა.',
          ],
        },
        {
          heading: 'სანდოობა და უსაფრთხოება',
          body: 'ყოველი ჯავშნის დადასტურება სრულდება PostgreSQL-ის ტრანზაქციაში რიგის დაბლოკვითა და ბაზის დონის გადაფარვის კონსტრეინტით, რაც გამორიცხავს ორმაგ დაჯავშნას; ანგარიშები დაცულია სესიებითა და CSRF ტოკენებით.',
        },
      ],
      cta: {
        label: 'სასტუმროების დათვალიერება',
        to: '/hotels',
        secondaryLabel: 'დაამატე სასტუმრო',
        secondaryTo: '/profile?tab=hotels',
      },
    },
    help: {
      eyebrow: 'დახმარების ცენტრი',
      title: 'ხშირი კითხვები',
      intro: 'პასუხები ყველაზე ხშირ კითხვებზე ნომრის ძებნის, დაჯავშნის, გაუქმების, შეფასებებისა და სასტუმროს მართვის შესახებ.',
      sections: [
        {
          heading: 'როგორ დავჯავშნო ნომერი?',
          body: 'შედი ანგარიშში, გახსენი სასურველი ნომრის გვერდი, კალენდარში აირჩიე შესვლისა და გასვლის თარიღები, გადაამოწმე ჯამური ფასი და გაგზავნე მოთხოვნა. მოთხოვნა იწყება „მოლოდინში“ სტატუსით და მფლობელის პასუხს პროფილში ნახავ.',
        },
        {
          heading: 'როდის იკავებს ჯავშანი თარიღებს კალენდარში?',
          body: 'კალენდარში ღამეებს იკავებს მხოლოდ დადასტურებული (Confirmed) ჯავშანი. გასვლის დღე დაკავებულ ღამედ არ ითვლება, ამიტომ იმავე დღეს სხვა სტუმარს შესვლა შეუძლია.',
        },
        {
          heading: 'როგორ და როდემდე შემიძლია ჯავშნის გაუქმება?',
          body: 'მოლოდინში მყოფი ან დადასტურებული ჯავშნის გაუქმება შესაძლებელია „პროფილი → ჩემი ჯავშნები“-დან მხოლოდ შესვლის დღემდე (თბილისის დროით). შესვლის დღეს ან მის შემდეგ გაუქმება იბლოკება. გაუქმებული ჩანაწერი რჩება ისტორიაში.',
        },
        {
          heading: 'თუ ნომრის ფასი შეიცვალა, ჩემი ჯავშნის ფასიც შეიცვლება?',
          body: 'არა. სისტემა მოთხოვნის გაგზავნის მომენტშივე აფიქსირებს ღამისა და ჯამურ ფასს. ნომრის ფასის შემდგომი ცვლილება უკვე შექმნილ ჯავშანზე არ აისახება.',
        },
        {
          heading: 'ვის შეუძლია სასტუმროს შეფასების დატოვება?',
          body: 'შეფასების (1–5 ვარსკვლავი და კომენტარი) დატოვება შეუძლია მხოლოდ იმ სტუმარს, ვისაც აქვს დადასტურებული და უკვე დასრულებული ჯავშანი — „ჩემი ჯავშნები → ისტორია“ განყოფილებიდან (თითო ჯავშანზე 1 შეფასება).',
        },
        {
          heading: 'როგორ დავამატო ჩემი სასტუმრო საიტზე?',
          body: 'შედი ანგარიშში და გადადი „პროფილი → ჩემი სასტუმროები → სასტუმროს დამატება“. ახალი სასტუმრო გადის ადმინისტრატორის მოდერაციას. გამოქვეყნებული სასტუმროს ტექსტის ან ფოტოს შეცვლა აბრუნებს მას ხელახალ განხილვაზე, ხოლო დროებითი გამორთვა („აქტიური სასტუმრო“) გამოქვეყნების სტატუსს არ ცვლის.',
        },
      ],
      cta: {
        label: 'ნომრების ძებნა',
        to: '/rooms',
        secondaryLabel: 'დაგვიკავშირდი',
        secondaryTo: '/contact',
      },
    },
    contact: {
      eyebrow: 'კონტაქტი',
      title: 'დაგვიკავშირდი',
      intro: 'გაქვს კითხვა ჯავშანზე, სასტუმროს გამოქვეყნებაზე ან ანგარიშზე? დაგვიკავშირდი ქვემოთ მითითებული არხებით ან შეამოწმე სტატუსი პირდაპირ პროფილში.',
      highlights: [
        { value: 'ორშ – კვი', label: '09:00 – 21:00 (თბილისის დრო)' },
        { value: '< 2 სთ', label: 'საშუალო პასუხის დრო' },
        { value: 'თბილისი', label: 'საქართველო' },
      ],
      sections: [
        {
          heading: 'სტუმრების მხარდაჭერა',
          body: 'ჯავშნის სტატუსის, თარიღების ან გაუქმების შესახებ ინფორმაცია ყოველთვის განახლებულია „პროფილი → ჩემი ჯავშნები“-ში. დამატებითი კითხვებისთვის მოგვწერე: support@darchi.ge ან დაგვირეკე: +995 32 200 10 20.',
        },
        {
          heading: 'სასტუმროებისა და პარტნიორების მხარდაჭერა',
          body: 'თუ გჭირდება დახმარება სასტუმროს მოდერაციაზე, ფოტოების ატვირთვაზე ან ნომრების კონფიგურაციაზე, მოგვწერე partners@darchi.ge-ზე შენი მომხმარებლისა და სასტუმროს სახელით.',
        },
        {
          heading: 'მისამართი',
          body: 'რუსთაველის გამზირი 24, თბილისი 0108, საქართველო. ყველა ჯავშანი და გაუქმება სრულდება ონლაინ, „დარჩის“ ანგარიშიდან.',
        },
      ],
      cta: {
        label: 'ხშირი კითხვები',
        to: '/help',
        secondaryLabel: 'ჩემი პროფილი',
        secondaryTo: '/profile',
      },
    },
    terms: {
      eyebrow: 'წესები',
      title: 'გამოყენების პირობები',
      intro: 'გთხოვთ, ყურადღებით გაეცნოთ პლატფორმა „დარჩის“ გამოყენების, დაჯავშნისა და სასტუმროს განთავსების ძირითად წესებს.',
      sections: [
        {
          heading: '1. ანგარიში და სიზუსტე',
          body: 'რეგისტრაციისას აუცილებელია ზუსტი საკონტაქტო მონაცემების (სახელი, გვარი, ელფოსტა, ტელეფონი) მითითება. მომხმარებელი პასუხისმგებელია საკუთარი პაროლის უსაფრთხოებაზე.',
        },
        {
          heading: '2. ჯავშნის მოთხოვნა და დადასტურება',
          body: 'საიტიდან გაგზავნილი მოთხოვნა იწყება მოლოდინის სტატუსით და აფიქსირებს მოქმედ ფასს. ჯავშანი ძალაში შედის მხოლოდ სასტუმროს მფლობელის დადასტურების შემდეგ. ერთი სტუმრის მიერ იმავე ნომერზე გადაფარული დუბლიკატი მოთხოვნები ავტომატურად იბლოკება.',
        },
        {
          heading: '3. გაუქმების წესი',
          body: 'მოლოდინში მყოფი ან დადასტურებული ჯავშნის გაუქმება შესაძლებელია პროფილიდან მხოლოდ შესვლის დღემდე (Asia/Tbilisi). შესვლის დღის დადგომის შემდეგ გაუქმება მიუწვდომელია.',
        },
        {
          heading: '4. სასტუმროს მფლობელის პასუხისმგებლობა',
          body: 'მფლობელი ვალდებულია უზრუნველყოს ნომრების, ფასებისა და ტევადობის სიზუსტე. მფლობელს ეკრძალება საკუთარ სასტუმროში ნომრის დაჯავშნა. გამოქვეყნებული სასტუმროს შინაარსის შეცვლა ექვემდებარება ხელახალ მოდერაციას.',
        },
        {
          heading: '5. შეფასებები და ქცევის წესები',
          body: 'შეფასება უნდა ასახავდეს რეალურ დასრულებულ ვიზიტს და იყოს კორექტული. ადმინისტრაციას აქვს წესების დამრღვევი ჩანაწერების მოდერაციის უფლება.',
        },
      ],
    },
    privacy: {
      eyebrow: 'კონფიდენციალურობა',
      title: 'კონფიდენციალურობის პოლიტიკა',
      intro: 'ჩვენ ვინახავთ მხოლოდ იმ მონაცემებს, რაც აუცილებელია ანგარიშის ფუნქციონირებისთვის, ჯავშნის დამუშავებისა და სტუმარსა და მფლობელს შორის კომუნიკაციისთვის.',
      sections: [
        {
          heading: 'რა მონაცემებს ვინახავთ',
          body: 'რეგისტრაციისა და დაჯავშნისას ინახება სახელი, გვარი, მომხმარებლის სახელი, ელფოსტა, ტელეფონის ნომერი, ჯავშნის თარიღები და ფორმაში მითითებული საკონტაქტო ინფორმაცია.',
        },
        {
          heading: 'მონაცემთა გამოყენება და დაცვა',
          body: 'მონაცემები გამოიყენება მხოლოდ სესიის მართვისთვის, არჩეული სასტუმროს მფლობელთან ჯავშნის კონტაქტის გადასაცემად, სტატუსის შეტყობინებებისთვის და სპამისგან დასაცავად.',
          points: [
            'პაროლები ინახება მხოლოდ დაშიფრული ჰეშის სახით (PBKDF2).',
            'თქვენი პირადი მონაცემები მესამე პირებს არ გადაეცემა.',
          ],
        },
        {
          heading: 'მონაცემების მართვა',
          body: 'პირადი ინფორმაციის განახლება და პაროლის შეცვლა ნებისმიერ დროს შეგიძლიათ „პროფილი → პირადი ინფორმაცია“-დან. ანგარიშის წაშლის მოთხოვნისთვის მოგვწერეთ support@darchi.ge-ზე.',
        },
      ],
    },
    cookies: {
      eyebrow: 'უსაფრთხოება',
      title: 'ქუქიები და ლოკალური მეხსიერება',
      intro: '„დარჩი“ იყენებს მხოლოდ ტექნიკურად აუცილებელ ქუქიებს ავტორიზაციისა და უსაფრთხოებისთვის — სარეკლამო ან მესამე მხარის თრექინგ-ქუქიები არ გამოიყენება.',
      sections: [
        {
          heading: 'სესიის ქუქი (sessionid)',
          body: 'HttpOnly და SameSite=Lax დაცული ქუქი, რომელიც სისტემაში შესვლის შემდეგ ინარჩუნებს თქვენს სესიას და გამოსვლისთანავე იშლება.',
        },
        {
          heading: 'CSRF დაცვის ქუქი (csrftoken)',
          body: 'იცავს ყველა მოთხოვნას (რეგისტრაცია, შესვლა, ჯავშნები, სასტუმროს მართვა, შეფასებები, რჩეულები) Cross-Site Request Forgery შეტევებისგან.',
        },
        {
          heading: 'ენისა და თემის არჩევანი (localStorage)',
          body: 'ბრაუზერის ლოკალურ მეხსიერებაში ინახება თქვენ მიერ არჩეული ენა (KA ან EN) და თემა (ღია ან მუქი), რათა მომდევნო ვიზიტზე ხელახლა არჩევა აღარ დაგჭირდეთ.',
        },
      ],
    },
  }
}

export default function InfoPage({ page }: { page: PageKey }) {
  const { locale } = useI18n()
  const content = getPages(locale)[page]

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <header className="space-y-3">
        <p className="text-sm font-semibold text-brand">{content.eyebrow}</p>
        <h1 className="d-title">{content.title}</h1>
        <p className="max-w-2xl leading-relaxed text-stone-600">{content.intro}</p>
      </header>

      {content.highlights && (
        <dl className="grid gap-4 sm:grid-cols-3">
          {content.highlights.map((item) => (
            <div key={item.label} className="d-panel space-y-1">
              <dt className="text-sm text-stone-600">{item.label}</dt>
              <dd className="text-2xl font-semibold text-brand">{item.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="space-y-4">
        {content.sections.map((section, index) =>
          page === 'help' ? (
            <details key={section.heading} open={index === 0} className="d-panel">
              <summary className="cursor-pointer font-semibold text-ink">{section.heading}</summary>
              <p className="mt-3 text-sm leading-relaxed text-stone-700">{section.body}</p>
            </details>
          ) : (
            <section key={section.heading} className="d-panel space-y-3">
              <h2 className="text-lg font-semibold">{section.heading}</h2>
              <p className="text-sm leading-relaxed text-stone-700">{section.body}</p>
              {section.points && (
                <ul className="list-disc space-y-1.5 pl-5 text-sm text-stone-700">
                  {section.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              )}
            </section>
          ),
        )}
      </div>

      {content.cta && (
        <div className="flex flex-wrap gap-3 pt-2">
          <Link to={content.cta.to} className="d-button">
            {content.cta.label}
          </Link>
          {content.cta.secondaryLabel && content.cta.secondaryTo && (
            <Link to={content.cta.secondaryTo} className="d-button d-secondary">
              {content.cta.secondaryLabel}
            </Link>
          )}
        </div>
      )}
    </main>
  )
}
