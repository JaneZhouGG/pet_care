import pg from "pg";

const { Pool } = pg;
const allowedPetTypes = new Set(["猫咪", "小型犬", "中型犬", "大型犬"]);
const allowedServiceTypes = new Set(["基础洁净洗护", "造型精修", "皮毛养护", "接送洗护"]);

let pool;

function createPoolConfig(connectionString) {
  const url = new URL(connectionString);
  url.searchParams.delete("sslmode");

  return {
    connectionString: url.toString(),
    ssl: { rejectUnauthorized: false },
  };
}

function getPool(databaseUrl) {
  if (!databaseUrl) {
    throw new Error("后端缺少 DATABASE_URL，无法连接 Supabase Session Pool。");
  }

  if (!pool) {
    pool = new Pool(createPoolConfig(databaseUrl));
  }

  return pool;
}

function normalizeAppointment(input) {
  const appointment = {
    parentName: String(input.parentName || "").trim(),
    phone: String(input.phone || "").trim(),
    petType: String(input.petType || "").trim(),
    serviceType: String(input.serviceType || "").trim(),
    note: String(input.note || "").trim(),
  };

  if (!appointment.parentName) {
    throw new Error("请填写家长姓名。");
  }

  if (!appointment.phone) {
    throw new Error("请填写联系电话。");
  }

  if (!allowedPetTypes.has(appointment.petType)) {
    throw new Error("请选择有效的宠物类型。");
  }

  if (!allowedServiceTypes.has(appointment.serviceType)) {
    throw new Error("请选择有效的预约服务。");
  }

  return appointment;
}

async function insertAppointment(databaseUrl, input) {
  const appointment = normalizeAppointment(input);
  const result = await getPool(databaseUrl).query(
    `insert into public.appointments (
      parent_name,
      phone,
      pet_type,
      service_type,
      note
    ) values ($1, $2, $3, $4, $5)
    returning id, status, created_at`,
    [
      appointment.parentName,
      appointment.phone,
      appointment.petType,
      appointment.serviceType,
      appointment.note || null,
    ]
  );

  return result.rows[0];
}

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

export default async (req) => {
  if (req.method !== "POST") {
    return jsonResponse(405, { message: "Method not allowed" });
  }

  try {
    const databaseUrl = Netlify.env.get("DATABASE_URL") || process.env.DATABASE_URL;
    const body = await req.json();
    const appointment = await insertAppointment(databaseUrl, body);

    return jsonResponse(201, { appointment });
  } catch (error) {
    const message = error instanceof Error ? error.message : "预约提交失败，请稍后再试。";
    const status = message.startsWith("请") ? 400 : 500;

    return jsonResponse(status, { message });
  }
};

export const config = {
  path: "/api/appointments",
};
