CREATE OR REPLACE FUNCTION public.seed_default_vehicles()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.vehicles (user_id, name, type, registration_number, odometer, health_score, image_url)
  VALUES
    (NEW.id, 'Kia Carens', 'car', 'TN14AA7116', 12000, 96, '/__l5e/assets-v1/458a021b-d1c2-4500-9f79-3c11dc15254f/kia-carens.png'),
    (NEW.id, 'Royal Enfield Classic 350', 'motorcycle', 'TN14AA0092', 8400, 92, '/__l5e/assets-v1/f6e2b1c1-0974-44b9-9dc0-e4ca359f7940/royal-enfield.png'),
    (NEW.id, 'Honda Activa 2G', 'scooter', 'To Be Updated Later', 24500, 88, '/__l5e/assets-v1/ae744677-e284-4ed7-adf4-17c115051800/honda-activa.png');
  RETURN NEW;
END; $function$;