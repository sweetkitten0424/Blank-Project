using System;
using System.Linq;
using System.Web.Security;
using SynergyClone.Data;
using SynergyClone.Models;

namespace SynergyClone
{
    public partial class PXP2_Login : System.Web.UI.Page
    {
        protected void Page_Load(object sender, EventArgs e)
        {
            // Only handle login on POST
            if (IsPostBack)
            {
                string username = Request.Form["username"];
                string password = Request.Form["password"];

                if (!string.IsNullOrEmpty(username) && !string.IsNullOrEmpty(password))
                {
                    using (var db = new SynergyContext())
                    {
                        // For demo: Use plain text password match. In production, hash the password and compare hashes.
                        string passwordHash = SimpleHash(password);

                        var user = db.Users.FirstOrDefault(u => u.Username == username && u.PasswordHash == passwordHash && u.Role == UserRole.Staff);

                        if (user != null)
                        {
                            FormsAuthentication.SetAuthCookie(user.Username, false);
                            Response.Redirect("~/Home/Default.aspx");
                        }
                        else
                        {
                            // Show error (in a real app, set a Label's text or similar)
                            Response.Write("<div style='color:red'>Invalid username or password</div>");
                        }
                    }
                }
            }
        }

        /// <summary>
        /// Simple hash function for demo only. Replace with a secure hash in production.
        /// </summary>
        static string SimpleHash(string input)
        {
            // For demo, just use a trivial hash. Replace with SHA256 or better in real use!
            return Convert.ToBase64String(System.Text.Encoding.UTF8.GetBytes(input));
        }
    }
}