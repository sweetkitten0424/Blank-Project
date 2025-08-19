namespace SynergyClone.Migrations
{
    using System.Data.Entity.Migrations;

    internal sealed class Configuration : DbMigrationsConfiguration<SynergyClone.Data.SynergyContext>
    {
        public Configuration()
        {
            AutomaticMigrationsEnabled = false;
        }

        protected override void Seed(SynergyClone.Data.SynergyContext context)
        {
            // Add default staff user
            context.Users.AddOrUpdate(
                u => u.Username,
                new SynergyClone.Models.User
                {
                    Username = "admin",
                    PasswordHash = SimpleHash("admin"),
                    Role = SynergyClone.Models.UserRole.Staff,
                    Email = "admin@synergy.com"
                },
                new SynergyClone.Models.User
                {
                    Username = "teacher1",
                    PasswordHash = SimpleHash("teacher1"),
                    Role = SynergyClone.Models.UserRole.Teacher,
                    Email = "teacher1@synergy.com"
                },
                new SynergyClone.Models.User
                {
                    Username = "parent1",
                    PasswordHash = SimpleHash("parent1"),
                    Role = SynergyClone.Models.UserRole.Parent,
                    Email = "parent1@synergy.com"
                },
                new SynergyClone.Models.User
                {
                    Username = "student1",
                    PasswordHash = SimpleHash("student1"),
                    Role = SynergyClone.Models.UserRole.Student,
                    Email = "student1@synergy.com"
                }
            );
        }

        private static string SimpleHash(string input)
        {
            return System.Convert.ToBase64String(System.Text.Encoding.UTF8.GetBytes(input));
        }
    }
}