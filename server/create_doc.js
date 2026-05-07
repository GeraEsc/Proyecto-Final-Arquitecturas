import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const doc = await prisma.user.create({
    data: {
      fullName: "Dr. Gregory House",
      email: "house@princeton.com",
      passwordHash: "123456",
      role: "DOCTOR",
      doctor: {
        create: {
          specialty: "Diagnostician",
          location: "Hospital Central",
          experience: 20
        }
      }
    },
    include: { doctor: true }
  });
  console.log("-----------------------------------------");
  console.log("ID DEL DOCTOR:", doc.doctor.id);
  console.log("-----------------------------------------");
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
