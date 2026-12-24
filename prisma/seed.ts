import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma";
import { ensureSeedUpload } from "./seed-utils";

async function main() {
  console.log("Seeding FixTrack AI database with real user profiles and uploaded photos...");

  // 1. Maintenance Teams
  const roadTeam = await prisma.team.upsert({
    where: { name: "North Zone Road Repair Unit" },
    update: {},
    create: {
      name: "North Zone Road Repair Unit",
      specialty: "ROAD_DAMAGE",
      description: "Asphalt resurfacing, pothole patching, and flyover surface reconstruction.",
      phone: "+91-11-4000-0101",
      status: "ACTIVE",
    },
  });

  const trafficTeam = await prisma.team.upsert({
    where: { name: "Urban Mobility & Safety Squad" },
    update: {},
    create: {
      name: "Urban Mobility & Safety Squad",
      specialty: "PUBLIC_SAFETY",
      description: "Handles congested arterial roads, lane markings, encroachments, and signal safety.",
      phone: "+91-22-4000-0102",
      status: "ACTIVE",
    },
  });

  const drainageTeam = await prisma.team.upsert({
    where: { name: "Monsoon Drainage & Road Crew" },
    update: {},
    create: {
      name: "Monsoon Drainage & Road Crew",
      specialty: "DRAINAGE",
      description: "Clears waterlogged potholes, blocked storm drains, and monsoon road damage.",
      phone: "+91-79-4000-0103",
      status: "ACTIVE",
    },
  });

  // 2. Real User Profiles (passwords hashed with bcrypt)
  const citizenHash = await bcrypt.hash("citizen123", 10);
  const officerHash = await bcrypt.hash("admin123", 10);
  const workerHash = await bcrypt.hash("worker123", 10);

  const rohan = await prisma.user.upsert({
    where: { email: "rohan.verma@fixtrack.local" },
    update: {},
    create: {
      name: "Rohan Verma",
      email: "rohan.verma@fixtrack.local",
      passwordHash: citizenHash,
      role: "CITIZEN",
      phone: "+91-98110-44210",
    },
  });

  const priya = await prisma.user.upsert({
    where: { email: "priya.nair@fixtrack.local" },
    update: {},
    create: {
      name: "Priya Nair",
      email: "priya.nair@fixtrack.local",
      passwordHash: citizenHash,
      role: "CITIZEN",
      phone: "+91-98204-77125",
    },
  });

  const arjun = await prisma.user.upsert({
    where: { email: "arjun.patel@fixtrack.local" },
    update: {},
    create: {
      name: "Arjun Patel",
      email: "arjun.patel@fixtrack.local",
      passwordHash: citizenHash,
      role: "CITIZEN",
      phone: "+91-98982-31094",
    },
  });

  const officer = await prisma.user.upsert({
    where: { email: "officer@fixtrack.local" },
    update: {},
    create: {
      name: "Meera Kulkarni",
      email: "officer@fixtrack.local",
      passwordHash: officerHash,
      role: "MUNICIPAL",
      phone: "+91-22-4100-2001",
    },
  });

  const worker = await prisma.user.upsert({
    where: { email: "worker@fixtrack.local" },
    update: {},
    create: {
      name: "Vikram Singh",
      email: "worker@fixtrack.local",
      passwordHash: workerHash,
      role: "MAINTENANCE",
      phone: "+91-11-4100-3001",
      teamId: roadTeam.id,
    },
  });

  // Also ensure the quick demo citizen login works using Rohan's profile
  await prisma.user.upsert({
    where: { email: "citizen@fixtrack.local" },
    update: { name: "Rohan Verma" },
    create: {
      name: "Rohan Verma",
      email: "citizen@fixtrack.local",
      passwordHash: citizenHash,
      role: "CITIZEN",
      phone: "+91-98110-44210",
    },
  });

  // Ensure demo photographs are stored in the Upload table (non-destructive)
  const [delhiImage, mumbaiImage, ahmedabadImage] = await Promise.all([
    ensureSeedUpload("complaints/delhi-uneven-road.jpg"),
    ensureSeedUpload("complaints/mumbai-traffic-road.jpg"),
    ensureSeedUpload("complaints/ahmedabad-rain-potholes.jpg"),
  ]);

  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 60 * 60 * 1000);

  // Complaint 1: Delhi uneven / broken road (idempotent: skip if already seeded)
  if (!(await prisma.complaint.findUnique({ where: { trackingNumber: "FT-2026-0001" } }))) {
  await prisma.complaint.create({
    data: {
      trackingNumber: "FT-2026-0001",
      userId: rohan.id,
      title: "Broken and uneven asphalt surface on Outer Ring Road flyover",
      description:
        "A long stretch of the flyover carriageway has completely broken up into loose asphalt chunks and uneven ridges. Vehicles are forced into one narrow lane creating a serious accident risk.",
      category: "ROAD_DAMAGE",
      severity: "CRITICAL",
      priorityScore: 91,
      priorityLevel: "CRITICAL",
      priorityReason:
        "Severity CRITICAL (40) + Safety risk (25) + Location CRITICAL (15) + Pending (11 -> capped 10)",
      publicSafetyRisk: true,
      locationImpact: "CRITICAL",
      status: "IN_PROGRESS",
      latitude: 28.7041,
      longitude: 77.1025,
      street: "Outer Ring Road Flyover, Lane 2",
      area: "Pitampura",
      city: "New Delhi",
      postalCode: "110034",
      landmark: "Near Netaji Subhash Place Metro",
      address: "Outer Ring Road Flyover, Pitampura, New Delhi, 110034",
      durationNoticed: "2–3 days",
      contactPreference: "IN_APP",
      isPublic: true,
      clusterKey: "ROAD_DAMAGE:28.704,77.102",
      createdAt: hoursAgo(36),
      images: {
        create: {
          imagePath: "/api/uploads?file=complaints%2Fdelhi-uneven-road.jpg",
          fileName: "delhi-uneven-road.jpg",
          mimeType: "image/jpeg",
          sizeBytes: delhiImage.sizeBytes,
        },
      },
      aiDetections: {
        create: {
          detectedCategory: "ROAD_DAMAGE",
          detectedIssue: "Severe Uneven & Broken Road Surface",
          description:
            "Large section of milled/fractured asphalt debris covering an active flyover lane with pedestrian and vehicle proximity.",
          severity: "CRITICAL",
          confidence: 0.96,
          publicSafetyRisk: true,
          recommendedAction:
            "Clear loose asphalt debris immediately, maintain hard barricades, and relay hot-mix surface layer.",
          requiresHumanReview: true,
          detectionsJson: JSON.stringify([
            { label: "Broken Asphalt Debris", confidence: 0.96 },
            { label: "Uneven Carriageway", confidence: 0.93 },
          ]),
          model: "gemini-2.5-flash",
        },
      },
      history: {
        create: [
          {
            changedById: rohan.id,
            previousStatus: null,
            newStatus: "SUBMITTED",
            notes: "Complaint submitted with photo evidence by Rohan Verma.",
            createdAt: hoursAgo(36),
          },
          {
            changedById: officer.id,
            previousStatus: "SUBMITTED",
            newStatus: "PENDING_REVIEW",
            notes: "AI triage completed (CRITICAL, score 91).",
            createdAt: hoursAgo(35),
          },
          {
            changedById: officer.id,
            previousStatus: "PENDING_REVIEW",
            newStatus: "IN_PROGRESS",
            notes: "Dispatched North Zone Road Repair Unit for debris removal and resurfacing.",
            createdAt: hoursAgo(12),
          },
        ],
      },
    },
  });
  }

  const delhi = await prisma.complaint.findUniqueOrThrow({
    where: { trackingNumber: "FT-2026-0001" },
    select: { id: true },
  });
  if (!(await prisma.assignment.findFirst({ where: { complaintId: delhi.id } }))) {
    await prisma.assignment.create({
      data: {
        complaintId: delhi.id,
        teamId: roadTeam.id,
        workerId: worker.id,
        assignedById: officer.id,
        status: "IN_PROGRESS",
        instructions: "Clear broken asphalt slabs and cordon off Lane 2 before evening rush hour.",
      },
    });
  }

  // Complaint 2: Mumbai congested traffic road
  if (!(await prisma.complaint.findUnique({ where: { trackingNumber: "FT-2026-0002" } }))) {
  await prisma.complaint.create({
    data: {
      trackingNumber: "FT-2026-0002",
      userId: priya.id,
      title: "Severe road congestion and bottleneck on LBS Marg junction",
      description:
        "Heavy auto-rickshaw and delivery vehicle crowding combined with roadside encroachment has shrunk the usable width of both lanes, causing gridlock and unsafe pedestrian crossing.",
      category: "PUBLIC_SAFETY",
      severity: "HIGH",
      priorityScore: 76,
      priorityLevel: "HIGH",
      priorityReason: "Severity HIGH (30) + Safety risk (25) + Location HIGH (12) + Pending (9)",
      publicSafetyRisk: true,
      locationImpact: "HIGH",
      status: "PENDING_REVIEW",
      latitude: 19.076,
      longitude: 72.8777,
      street: "LBS Marg, Market Stretch",
      area: "Kurla West",
      city: "Mumbai",
      postalCode: "400070",
      landmark: "Opposite Kurla Station East Gate",
      address: "LBS Marg, Kurla West, Mumbai, 400070",
      durationNoticed: "More than a month",
      contactPreference: "EMAIL",
      isPublic: true,
      clusterKey: "PUBLIC_SAFETY:19.076,72.878",
      createdAt: hoursAgo(20),
      images: {
        create: {
          imagePath: "/api/uploads?file=complaints%2Fmumbai-traffic-road.jpg",
          fileName: "mumbai-traffic-road.jpg",
          mimeType: "image/jpeg",
          sizeBytes: mumbaiImage.sizeBytes,
        },
      },
      aiDetections: {
        create: {
          detectedCategory: "PUBLIC_SAFETY",
          detectedIssue: "Severe Traffic Bottleneck & Encroachment",
          description:
            "Dense multi-vehicle congestion across both carriageways with stalled vehicles and pedestrians sharing active lanes.",
          severity: "HIGH",
          confidence: 0.91,
          publicSafetyRisk: true,
          recommendedAction:
            "Deploy traffic management wardens, enforce no-parking zones, and clear roadside obstructions.",
          requiresHumanReview: true,
          detectionsJson: JSON.stringify([
            { label: "Arterial Congestion", confidence: 0.91 },
            { label: "Pedestrian Hazard", confidence: 0.87 },
          ]),
          model: "gemini-2.5-flash",
        },
      },
      history: {
        create: [
          {
            changedById: priya.id,
            previousStatus: null,
            newStatus: "SUBMITTED",
            notes: "Complaint submitted with photo evidence by Priya Nair.",
            createdAt: hoursAgo(20),
          },
          {
            changedById: officer.id,
            previousStatus: "SUBMITTED",
            newStatus: "PENDING_REVIEW",
            notes: "Queued for municipal review and traffic coordination.",
            createdAt: hoursAgo(19),
          },
        ],
      },
    },
  });
  }

  // Complaint 3: Ahmedabad rain potholes
  if (!(await prisma.complaint.findUnique({ where: { trackingNumber: "FT-2026-0003" } }))) {
  await prisma.complaint.create({
    data: {
      trackingNumber: "FT-2026-0003",
      userId: arjun.id,
      title: "Waterlogged potholes after rain on SG Highway service road",
      description:
        "Multiple deep potholes are hidden beneath muddy rainwater puddles across the entire junction. Two-wheelers are losing balance and splashing pedestrians daily.",
      category: "DRAINAGE",
      severity: "CRITICAL",
      priorityScore: 86,
      priorityLevel: "CRITICAL",
      priorityReason: "Severity CRITICAL (40) + Safety risk (25) + Location HIGH (12) + Pending (9)",
      publicSafetyRisk: true,
      locationImpact: "HIGH",
      status: "APPROVED",
      latitude: 23.0225,
      longitude: 72.5714,
      street: "SG Highway Service Road, Cross Rd",
      area: "Satellite",
      city: "Ahmedabad",
      postalCode: "380015",
      landmark: "Below Shivranjani Overbridge",
      address: "SG Highway Service Road, Satellite, Ahmedabad, 380015",
      durationNoticed: "About a week",
      contactPreference: "PHONE",
      isPublic: true,
      clusterKey: "DRAINAGE:23.022,72.572",
      createdAt: hoursAgo(14),
      images: {
        create: {
          imagePath: "/api/uploads?file=complaints%2Fahmedabad-rain-potholes.jpg",
          fileName: "ahmedabad-rain-potholes.jpg",
          mimeType: "image/jpeg",
          sizeBytes: ahmedabadImage.sizeBytes,
        },
      },
      aiDetections: {
        create: {
          detectedCategory: "DRAINAGE",
          detectedIssue: "Rainwater-Filled Potholes",
          description:
            "Multiple interconnected depressions submerged in standing muddy water directly in two-wheeler travel path.",
          severity: "CRITICAL",
          confidence: 0.94,
          publicSafetyRisk: true,
          recommendedAction:
            "Pump out standing water, clear roadside storm inlet, and fill potholes with cold-mix patching.",
          requiresHumanReview: true,
          detectionsJson: JSON.stringify([
            { label: "Submerged Potholes", confidence: 0.94 },
            { label: "Surface Waterlogging", confidence: 0.92 },
          ]),
          model: "gemini-2.5-flash",
        },
      },
      history: {
        create: [
          {
            changedById: arjun.id,
            previousStatus: null,
            newStatus: "SUBMITTED",
            notes: "Complaint submitted with photo evidence by Arjun Patel.",
            createdAt: hoursAgo(14),
          },
          {
            changedById: officer.id,
            previousStatus: "SUBMITTED",
            newStatus: "APPROVED",
            notes: "Approved for Monsoon Drainage & Road Crew dispatch.",
            createdAt: hoursAgo(6),
          },
        ],
      },
    },
  });
  }

  // Add real social engagement (likes & comments) linked to the real user profiles
  const [c1, c2, c3] = await Promise.all([
    prisma.complaint.findUnique({ where: { trackingNumber: "FT-2026-0001" } }),
    prisma.complaint.findUnique({ where: { trackingNumber: "FT-2026-0002" } }),
    prisma.complaint.findUnique({ where: { trackingNumber: "FT-2026-0003" } }),
  ]);

  if (c1 && c2 && c3) {
    const likePairs = [
      { complaintId: c1.id, userId: priya.id },
      { complaintId: c1.id, userId: arjun.id },
      { complaintId: c2.id, userId: rohan.id },
      { complaintId: c3.id, userId: rohan.id },
      { complaintId: c3.id, userId: priya.id },
    ];
    for (const pair of likePairs) {
      await prisma.complaintLike.upsert({
        where: {
          complaintId_userId: pair,
        },
        update: {},
        create: pair,
      });
    }

    const commentSeeds = [
      {
        complaintId: c1.id,
        userId: priya.id,
        content: "Drove past here yesterday evening — really dangerous for bikes after dark.",
      },
      {
        complaintId: c3.id,
        userId: rohan.id,
        content: "Same situation during every monsoon shower. Glad this is approved for repair.",
      },
    ];
    for (const comment of commentSeeds) {
      const existing = await prisma.complaintComment.findFirst({
        where: {
          complaintId: comment.complaintId,
          userId: comment.userId,
          content: comment.content,
        },
        select: { id: true },
      });
      if (!existing) {
        await prisma.complaintComment.create({ data: comment });
      }
    }
  }

  // Silence unused variable warning cleanly
  void trafficTeam;
  void drainageTeam;

  console.log("Seed complete with 3 real photo-backed complaints and user profiles!");
  console.log("Citizen logins (all password 'citizen123'):");
  console.log("  rohan.verma@fixtrack.local (Delhi)");
  console.log("  priya.nair@fixtrack.local  (Mumbai)");
  console.log("  arjun.patel@fixtrack.local (Ahmedabad)");
  console.log("  citizen@fixtrack.local     (alias)");
  console.log("Officer login: officer@fixtrack.local / admin123");
  console.log("Worker login:  worker@fixtrack.local  / worker123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
