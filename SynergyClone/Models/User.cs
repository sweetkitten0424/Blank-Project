using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace SynergyClone.Models
{
    public class User
    {
        public int Id { get; set; }

        [Required, MaxLength(64)]
        public string Username { get; set; }

        [Required, MaxLength(128)]
        public string PasswordHash { get; set; }

        [Required]
        public UserRole Role { get; set; }

        [Required, MaxLength(128)]
        public string Email { get; set; }
    }
}