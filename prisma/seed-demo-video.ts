/**
 * Non-destructive Karachi demo data seed for FixTrack AI demonstration video.
 * Does NOT delete existing user data. Uses upsert for users/teams and checks
 * trackingNumber before creating complaints.
 *
 * Demo password for all 3 accounts: DemoUser123!
 *   Citizen:  citizen@fixtrack.demo (Ahmed Khan)
 *   Officer:  officer@fixtrack.demo (Sarah Ahmed)
 *   Worker:   worker@fixtrack.demo  (Usman Ali)
 */
import bcrypt from "bcryptjs";
import path from "path";
import { prisma } from "../src/lib/prisma";
import { ensureSeedUpload } from "./seed-utils";

const DEMO_PASSWORD = "DemoUser123!";

async function main() {
  console.log("Seeding Karachi demonstration data (non-destructive)...");

  const seededUploads = await Promise.all([
    ensureSeedUpload("complaints/delhi-uneven-road.jpg"),
    ensureSeedUpload("complaints/mumbai-traffic-road.jpg"),
    ensureSeedUpload("complaints/ahmedabad-rain-potholes.jpg"),
  ]);
  const uploadSizesByFile = new Map(
    seededUploads.map((upload) => [upload.fileName, upload.sizeBytes])
  );

  const passHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  // Teams
  const roadTeam = await prisma.team.upsert({
    where: { name: "Karachi Road Works Squad A" },
    update: {},
    create: {
      name: "Karachi Road Works Squad A",
      specialty: "ROAD_DAMAGE",
      description: "Asphalt resurfacing, pothole patching, and arterial road repairs across Karachi.",
      phone: "+92-21-3555-0101",
      status: "ACTIVE",
    },
  });

  const drainageTeam = await prisma.team.upsert({
    where: { name: "Karachi Water & Sewerage Unit B" },
    update: {},
    create: {
      name: "Karachi Water & Sewerage Unit B",
      specialty: "DRAINAGE",
      description: "Blocked drains, open manholes, water leakage, and monsoon dewatering.",
      phone: "+92-21-3555-0102",
      status: "ACTIVE",
    },
  });

  const electricTeam = await prisma.team.upsert({
    where: { name: "Karachi Street Lighting & Safety Team" },
    update: {},
    create: {
      name: "Karachi Street Lighting & Safety Team",
      specialty: "ELECTRICITY",
      description: "Damaged streetlights, exposed wiring, and urgent night-safety repairs.",
      phone: "+92-21-3555-0103",
      status: "ACTIVE",
    },
  });

  // Demo Users (using existing app role enum values: CITIZEN, MUNICIPAL, MAINTENANCE)
  const citizen = await prisma.user.upsert({
    where: { email: "citizen@fixtrack.demo" },
    update: { name: "Ahmed Khan", passwordHash: passHash, role: "CITIZEN" },
    create: {
      name: "Ahmed Khan",
      email: "citizen@fixtrack.demo",
      passwordHash: passHash,
      role: "CITIZEN",
      phone: "+92-300-555-0111",
    },
  });

  const officer = await prisma.user.upsert({
    where: { email: "officer@fixtrack.demo" },
    update: { name: "Sarah Ahmed", passwordHash: passHash, role: "MUNICIPAL" },
    create: {
      name: "Sarah Ahmed",
      email: "officer@fixtrack.demo",
      passwordHash: passHash,
      role: "MUNICIPAL",
      phone: "+92-300-555-0222",
    },
  });

  const worker = await prisma.user.upsert({
    where: { email: "worker@fixtrack.demo" },
    update: { name: "Usman Ali", passwordHash: passHash, role: "MAINTENANCE", teamId: roadTeam.id },
    create: {
      name: "Usman Ali",
      email: "worker@fixtrack.demo",
      passwordHash: passHash,
      role: "MAINTENANCE",
      phone: "+92-300-555-0333",
      teamId: roadTeam.id,
    },
  });

  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 60 * 60 * 1000);

  const demoRecords = [
    {
      trackingNumber: "FT-DEMO-1001",
      title: "[DEMO] Major pothole on Shahrah-e-Faisal service lane",
      description:
        "Demonstration data: Deep pothole near Nursery Bus Stop forcing commuters to swerve into fast traffic.",
      category: "ROAD_DAMAGE",
      severity: "CRITICAL",
      priorityScore: 91,
      priorityLevel: "CRITICAL",
      priorityReason: "Severity CRITICAL (40) + Safety risk (25) + Arterial CRITICAL (15) + Pending (10)",
      publicSafetyRisk: true,
      locationImpact: "CRITICAL",
      status: "ASSIGNED",
      latitude: 24.8607,
      longitude: 67.0715,
      street: "Shahrah-e-Faisal Service Lane",
      area: "PECHS Block 6",
      city: "Karachi",
      postalCode: "75400",
      landmark: "Nursery Bus Stop",
      address: "Shahrah-e-Faisal Service Lane, PECHS Block 6, Karachi, 75400",
      clusterKey: "ROAD_DAMAGE:24.860,67.072",
      image: "complaints/delhi-uneven-road.jpg",
      teamId: roadTeam.id,
      assignStatus: "ASSIGNED",
      aiIssue: "Large Pothole",
      aiConf: 0.95,
      createdAt: hoursAgo(48),
    },
    {
      trackingNumber: "FT-DEMO-1002",
      title: "[DEMO] Repeated report: Pothole near Nursery Bus Stop",
      description:
        "Demonstration data: Second citizen report confirming the same severe pothole on Shahrah-e-Faisal service lane.",
      category: "ROAD_DAMAGE",
      severity: "HIGH",
      priorityScore: 76,
      priorityLevel: "HIGH",
      priorityReason: "Severity HIGH (30) + Safety risk (25) + Arterial HIGH (12) + Frequency (6) + Pending (3)",
      publicSafetyRisk: true,
      locationImpact: "HIGH",
      status: "PENDING_REVIEW",
      latitude: 24.8611,
      longitude: 67.0719,
      street: "Shahrah-e-Faisal Service Lane",
      area: "PECHS Block 6",
      city: "Karachi",
      postalCode: "75400",
      landmark: "Opposite Nursery Flyover",
      address: "Shahrah-e-Faisal, PECHS Block 6, Karachi, 75400",
      clusterKey: "ROAD_DAMAGE:24.860,67.072",
      image: "complaints/delhi-uneven-road.jpg",
      aiIssue: "Repeated Pothole Report",
      aiConf: 0.91,
      createdAt: hoursAgo(20),
    },
    {
      trackingNumber: "FT-DEMO-1003",
      title: "[DEMO] Open manhole creating pedestrian fall hazard",
      description:
        "Demonstration data: Missing manhole cover on the main walkway beside Clifton Block 5 park entrance.",
      category: "PUBLIC_SAFETY",
      severity: "CRITICAL",
      priorityScore: 89,
      priorityLevel: "CRITICAL",
      priorityReason: "Severity CRITICAL (40) + Safety risk (25) + High footfall (15) + Pending (9)",
      publicSafetyRisk: true,
      locationImpact: "CRITICAL",
      status: "APPROVED",
      latitude: 24.8138,
      longitude: 67.03,
      street: "Boat Basin Promenade",
      area: "Clifton Block 5",
      city: "Karachi",
      postalCode: "75600",
      landmark: "Clifton Park North Gate",
      address: "Boat Basin Promenade, Clifton Block 5, Karachi, 75600",
      clusterKey: "PUBLIC_SAFETY:24.814,67.030",
      image: "complaints/mumbai-traffic-road.jpg",
      aiIssue: "Open Manhole",
      aiConf: 0.96,
      createdAt: hoursAgo(18),
    },
    {
      trackingNumber: "FT-DEMO-1004",
      title: "[DEMO] Blocked drainage system flooding intersection",
      description:
        "Demonstration data: Rainwater and plastic debris blocking storm drain grate at University Road.",
      category: "DRAINAGE",
      severity: "HIGH",
      priorityScore: 73,
      priorityLevel: "HIGH",
      priorityReason: "Severity HIGH (30) + Safety risk (25) + Location HIGH (12) + Pending (6)",
      publicSafetyRisk: true,
      locationImpact: "HIGH",
      status: "IN_PROGRESS",
      latitude: 24.918,
      longitude: 67.0971,
      street: "University Road",
      area: "Gulshan-e-Iqbal Block 13",
      city: "Karachi",
      postalCode: "75300",
      landmark: "Near Hasan Square",
      address: "University Road, Gulshan-e-Iqbal Block 13, Karachi, 75300",
      clusterKey: "DRAINAGE:24.918,67.098",
      image: "complaints/ahmedabad-rain-potholes.jpg",
      teamId: drainageTeam.id,
      assignStatus: "IN_PROGRESS",
      aiIssue: "Blocked Storm Drain",
      aiConf: 0.92,
      createdAt: hoursAgo(30),
    },
    {
      trackingNumber: "FT-DEMO-1005",
      title: "[DEMO] Water leakage near residential apartments",
      description:
        "Demonstration data: Continuous clean water leaking from underground pipe outside North Nazimabad Block H.",
      category: "WATER_INFRASTRUCTURE",
      severity: "HIGH",
      priorityScore: 68,
      priorityLevel: "HIGH",
      priorityReason: "Severity HIGH (30) + Safety risk (20) + Residential HIGH (12) + Pending (6)",
      publicSafetyRisk: false,
      locationImpact: "HIGH",
      status: "REPAIR_SUBMITTED",
      latitude: 24.9372,
      longitude: 67.0425,
      street: "Street 5, Block H",
      area: "North Nazimabad",
      city: "Karachi",
      postalCode: "74700",
      landmark: "Near Five Star Chowrangi",
      address: "Street 5, Block H, North Nazimabad, Karachi, 74700",
      clusterKey: "WATER_INFRASTRUCTURE:24.938,67.042",
      image: "complaints/ahmedabad-rain-potholes.jpg",
      teamId: drainageTeam.id,
      assignStatus: "REPAIR_SUBMITTED",
      aiIssue: "Pipe Leakage",
      aiConf: 0.89,
      createdAt: hoursAgo(40),
    },
    {
      trackingNumber: "FT-DEMO-1006",
      title: "[DEMO] Damaged streetlight row on Tariq Road",
      description:
        "Demonstration data: Three streetlights out near Liberty Signal causing low visibility at night.",
      category: "ELECTRICITY",
      severity: "MEDIUM",
      priorityScore: 52,
      priorityLevel: "MEDIUM",
      priorityReason: "Severity MEDIUM (20) + Night risk (15) + Location MODERATE (10) + Pending (7)",
      publicSafetyRisk: false,
      locationImpact: "MODERATE",
      status: "VERIFICATION",
      latitude: 24.8719,
      longitude: 67.0587,
      street: "Tariq Road",
      area: "PECHS Block 2",
      city: "Karachi",
      postalCode: "75400",
      landmark: "Liberty Signal",
      address: "Tariq Road, PECHS Block 2, Karachi, 75400",
      clusterKey: "ELECTRICITY:24.872,67.058",
      teamId: electricTeam.id,
      assignStatus: "REPAIR_SUBMITTED",
      aiIssue: "Damaged Streetlight",
      aiConf: 0.84,
      createdAt: hoursAgo(60),
    },
    {
      trackingNumber: "FT-DEMO-1007",
      title: "[DEMO] Garbage accumulation near Saddar market alley",
      description:
        "Demonstration data: Overflowing refuse pile obstructing pedestrian passage behind Empress Market.",
      category: "WASTE_MANAGEMENT",
      severity: "MEDIUM",
      priorityScore: 46,
      priorityLevel: "MEDIUM",
      priorityReason: "Severity MEDIUM (20) + Hygiene impact (10) + Market MODERATE (8) + Pending (8)",
      publicSafetyRisk: false,
      locationImpact: "MODERATE",
      status: "RESOLVED",
      latitude: 24.862,
      longitude: 67.0261,
      street: "Preedy Street",
      area: "Saddar",
      city: "Karachi",
      postalCode: "74400",
      landmark: "Empress Market",
      address: "Preedy Street, Saddar, Karachi, 74400",
      clusterKey: "WASTE_MANAGEMENT:24.862,67.026",
      teamId: roadTeam.id,
      assignStatus: "VERIFIED",
      aiIssue: "Garbage Accumulation",
      aiConf: 0.88,
      createdAt: hoursAgo(96),
    },
    {
      trackingNumber: "FT-DEMO-1008",
      title: "[DEMO] Damaged road surface patch — Korangi Industrial",
      description: "Demonstration data: Initial submitted report awaiting triage.",
      category: "ROAD_DAMAGE",
      severity: "LOW",
      priorityScore: 30,
      priorityLevel: "LOW",
      priorityReason: "Severity LOW (10) + No safety risk (0) + Location MODERATE (8) + Pending (2)",
      publicSafetyRisk: false,
      locationImpact: "LOW",
      status: "SUBMITTED",
      latitude: 24.835,
      longitude: 67.121,
      street: "Korangi Road Sector 15",
      area: "Korangi Industrial Area",
      city: "Karachi",
      postalCode: "74900",
      landmark: "Chamra Chowrangi",
      address: "Korangi Road Sector 15, Karachi, 74900",
      clusterKey: "ROAD_DAMAGE:24.836,67.122",
      aiIssue: "Minor Surface Cracks",
      aiConf: 0.78,
      createdAt: hoursAgo(4),
    },
    {
      trackingNumber: "FT-DEMO-1009",
      title: "[DEMO] Duplicate out-of-scope complaint sample",
      description: "Demonstration data: Example rejected complaint with recorded officer reason.",
      category: "ROAD_DAMAGE",
      severity: "LOW",
      priorityScore: 20,
      priorityLevel: "LOW",
      priorityReason: "Severity LOW (10) + Location LOW (4) + Pending (6)",
      publicSafetyRisk: false,
      locationImpact: "LOW",
      status: "REJECTED",
      rejectionReason: "Demonstration data: Insufficient photo evidence — please resubmit clearer image.",
      latitude: 24.892,
      longitude: 67.074,
      street: "Civic Center Lane",
      area: "Gulshan-e-Iqbal",
      city: "Karachi",
      postalCode: "75300",
      landmark: "Expo Center Gate 1",
      address: "Civic Center Lane, Gulshan-e-Iqbal, Karachi, 75300",
      clusterKey: "ROAD_DAMAGE:24.892,67.074",
      createdAt: hoursAgo(72),
    },
  ];

  let primaryPotholeId: string | null = null;
  let duplicatePotholeId: string | null = null;

  for (const r of demoRecords) {
    const existing = await prisma.complaint.findUnique({
      where: { trackingNumber: r.trackingNumber },
    });
    if (existing) {
      if (r.trackingNumber === "FT-DEMO-1001") primaryPotholeId = existing.id;
      if (r.trackingNumber === "FT-DEMO-1002") duplicatePotholeId = existing.id;
      continue;
    }

    const created = await prisma.complaint.create({
      data: {
        trackingNumber: r.trackingNumber,
        userId: citizen.id,
        title: r.title,
        description: r.description,
        category: r.category,
        severity: r.severity,
        priorityScore: r.priorityScore,
        priorityLevel: r.priorityLevel,
        priorityReason: r.priorityReason,
        publicSafetyRisk: r.publicSafetyRisk,
        locationImpact: r.locationImpact,
        status: r.status,
        rejectionReason: r.rejectionReason ?? null,
        latitude: r.latitude,
        longitude: r.longitude,
        street: r.street,
        area: r.area,
        city: r.city,
        postalCode: r.postalCode,
        landmark: r.landmark,
        address: r.address,
        durationNoticed: "About a week",
        contactPreference: "IN_APP",
        isPublic: true,
        clusterKey: r.clusterKey,
        createdAt: r.createdAt,
        images: r.image
          ? {
              create: {
                imagePath: `/api/uploads?file=${encodeURIComponent(r.image)}`,
                fileName: path.basename(r.image),
                mimeType: "image/jpeg",
                sizeBytes: uploadSizesByFile.get(path.basename(r.image)) ?? 80000,
              },
            }
          : undefined,
        aiDetections: r.aiIssue
          ? {
              create: {
                detectedCategory: r.category,
                detectedIssue: r.aiIssue,
                description: `[Seeded Demo Result] ${r.description}`,
                severity: r.severity,
                confidence: r.aiConf ?? 0.85,
                publicSafetyRisk: r.publicSafetyRisk,
                recommendedAction: "Inspect site and dispatch appropriate municipal maintenance crew.",
                requiresHumanReview: true,
                model: "seeded-demo-data",
              },
            }
          : undefined,
        history: {
          create: [
            {
              changedById: citizen.id,
              previousStatus: null,
              newStatus: "SUBMITTED",
              notes: "Demo complaint submitted by Ahmed Khan.",
              createdAt: r.createdAt,
            },
            ...(r.status !== "SUBMITTED"
              ? [
                  {
                    changedById: officer.id,
                    previousStatus: "SUBMITTED",
                    newStatus: r.status,
                    notes: `Seeded demo workflow stage: ${r.status.replaceAll("_", " ")}.`,
                    createdAt: new Date(r.createdAt.getTime() + 3600_000),
                  },
                ]
              : []),
          ],
        },
      },
    });

    if (r.trackingNumber === "FT-DEMO-1001") primaryPotholeId = created.id;
    if (r.trackingNumber === "FT-DEMO-1002") duplicatePotholeId = created.id;

    if (r.teamId && r.assignStatus) {
      await prisma.assignment.create({
        data: {
          complaintId: created.id,
          teamId: r.teamId,
          workerId: r.teamId === roadTeam.id ? worker.id : null,
          assignedById: officer.id,
          status: r.assignStatus,
          instructions: `Please inspect and repair: ${r.title}`,
          notes:
            r.assignStatus === "VERIFIED"
              ? "Verified resolved by municipal officer Sarah Ahmed."
              : r.assignStatus === "REPAIR_SUBMITTED"
                ? "Repair work completed; photo evidence uploaded for officer review."
                : null,
          completedAt:
            r.assignStatus === "VERIFIED" || r.assignStatus === "REPAIR_SUBMITTED"
              ? hoursAgo(4)
              : null,
          evidence:
            r.assignStatus === "REPAIR_SUBMITTED" || r.assignStatus === "VERIFIED"
              ? {
                  create: {
                    uploadedById: worker.id,
                    imagePath: "/api/uploads?file=complaints%2Fdelhi-uneven-road.jpg",
                    evidenceType: "AFTER",
                    notes: "Demonstration after-repair evidence photo.",
                  },
                }
              : undefined,
        },
      });
    }
  }

  // Flag duplicate relationship between FT-DEMO-1001 and FT-DEMO-1002
  if (primaryPotholeId && duplicatePotholeId) {
    await prisma.complaintDuplicate.upsert({
      where: {
        primaryComplaintId_duplicateComplaintId: {
          primaryComplaintId: primaryPotholeId,
          duplicateComplaintId: duplicatePotholeId,
        },
      },
      update: {},
      create: {
        primaryComplaintId: primaryPotholeId,
        duplicateComplaintId: duplicatePotholeId,
        similarityScore: 0.89,
        distanceMeters: 58,
        status: "FLAGGED",
      },
    });
  }

  // Demo notifications
  const existingNotifs = await prisma.notification.count({ where: { userId: citizen.id } });
  if (existingNotifs === 0) {
    await prisma.notification.createMany({
      data: [
        {
          userId: citizen.id,
          title: "Crew assigned to FT-DEMO-1001",
          message: "Karachi Road Works Squad A is assigned to your Shahrah-e-Faisal pothole report.",
          type: "INFO",
        },
        {
          userId: officer.id,
          title: "Repair ready for verification",
          message: "FT-DEMO-1005 (Water leakage) has repair evidence awaiting your approval.",
          type: "WARNING",
        },
        {
          userId: worker.id,
          title: "New assigned task",
          message: "You have been assigned FT-DEMO-1001 on Shahrah-e-Faisal.",
          type: "CRITICAL",
        },
      ],
    });
  }

  console.log("Karachi demo seed complete!");
  console.log(`Password for all demo accounts: ${DEMO_PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
