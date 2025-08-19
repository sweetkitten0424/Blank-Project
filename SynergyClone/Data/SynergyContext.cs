using System.Data.Entity;

namespace SynergyClone.Data
{
    public class SynergyContext : DbContext
    {
        public SynergyContext() : base("SynergyDb") { }

        // TODO: Add DbSet<User>, DbSet<Student>, etc.
    }
}